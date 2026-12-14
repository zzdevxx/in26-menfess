import { redirect } from "next/navigation";
import type { AdminRole, AdminUserRecord } from "@/types/database";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  createServiceRoleClient,
  isServiceRoleConfigured,
} from "@/lib/supabase/admin";
import { hasPermission, type AdminPermission } from "@/lib/permissions";

export async function getCurrentAdmin(): Promise<AdminUserRecord | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase || !isServiceRoleConfigured()) {
    return null;
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const adminClient = createServiceRoleClient();
  const { data: adminRecord, error: dbError } = await adminClient
    .from("admin_users")
    .select("id, auth_user_id, email, full_name, role, is_active, created_at")
    .eq("auth_user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (dbError || !adminRecord) {
    return null;
  }

  return adminRecord as AdminUserRecord;
}

export async function requireAdminPage(
  requiredPermission?: AdminPermission
): Promise<AdminUserRecord> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  if (requiredPermission && !hasPermission(admin.role, requiredPermission)) {
    redirect("/admin/dashboard?denied=1");
  }

  return admin;
}

export async function requireAdminApi(
  allowedRolesOrPermission: AdminRole[] | AdminPermission
): Promise<{ admin: AdminUserRecord } | { error: string; status: number }> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return { error: "Autentikasi diperlukan.", status: 401 };
  }

  const allowed = Array.isArray(allowedRolesOrPermission)
    ? allowedRolesOrPermission.includes(admin.role)
    : hasPermission(admin.role, allowedRolesOrPermission);

  if (!allowed) {
    return {
      error: "Anda tidak memiliki izin untuk tindakan ini.",
      status: 403,
    };
  }

  return { admin };
}

export async function logAdminActivity(params: {
  adminId: string | null;
  action: string;
  targetId?: string | null;
  description: string;
  metadata?: Record<string, unknown>;
}) {
  if (!isServiceRoleConfigured()) return;
  try {
    const adminClient = createServiceRoleClient();
    await adminClient.from("activity_logs").insert({
      admin_id: params.adminId,
      action: params.action,
      target_id: params.targetId ?? null,
      description: params.description,
      metadata: params.metadata ?? {},
    });
  } catch {
    // Non-blocking audit log write
  }
}

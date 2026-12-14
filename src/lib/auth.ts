import { redirect } from "next/navigation";
import type { AdminRole, AdminUserRecord } from "@/types/database";
import { dbOne, dbQuery, isDbConfigured } from "@/lib/db";
import {
  getSessionTokenFromCookies,
  verifySessionToken,
} from "@/lib/session";
import { hasPermission, type AdminPermission } from "@/lib/permissions";

export async function getCurrentAdmin(): Promise<AdminUserRecord | null> {
  if (!isDbConfigured()) return null;

  const token = await getSessionTokenFromCookies();
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const admin = await dbOne<AdminUserRecord>(
    `SELECT id, email, full_name, role, is_active, created_at
     FROM public.admin_users
     WHERE id = $1 AND is_active = true`,
    [session.sub]
  );

  return admin;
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
  if (!isDbConfigured()) return;
  try {
    await dbQuery(
      `INSERT INTO public.activity_logs (admin_id, action, target_id, description, metadata)
       VALUES ($1, $2, $3, $4, $5::jsonb)`,
      [
        params.adminId,
        params.action,
        params.targetId ?? null,
        params.description,
        JSON.stringify(params.metadata ?? {}),
      ]
    );
  } catch {
    // Non-blocking audit log write
  }
}

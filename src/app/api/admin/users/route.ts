import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi, logAdminActivity } from "@/lib/auth";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import type { AdminRole } from "@/types/database";

export const dynamic = "force-dynamic";

const VALID_ROLES: AdminRole[] = ["super_admin", "moderator", "operator"];

export async function GET() {
  const auth = await requireAdminApi("manage_admins");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .from("admin_users")
    .select("id, auth_user_id, email, full_name, role, is_active, created_at")
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json(
      { error: "Gagal memuat daftar akun admin." },
      { status: 500 }
    );
  }

  return NextResponse.json({ users: data ?? [] });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi("manage_admins");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json().catch(() => null);
  const email = String(body?.email || "")
    .trim()
    .toLowerCase();
  const password = String(body?.password || "");
  const fullName = String(body?.fullName || "").trim();
  const role = String(body?.role || "") as AdminRole;

  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Email tidak valid." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: "Password minimal 8 karakter." },
      { status: 400 }
    );
  }
  if (!VALID_ROLES.includes(role)) {
    return NextResponse.json({ error: "Role tidak valid." }, { status: 400 });
  }

  const supabase = createServiceRoleClient();

  const { data: createdAuth, error: createError } =
    await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName || email },
    });

  if (createError || !createdAuth?.user) {
    return NextResponse.json(
      {
        error:
          createError?.message ||
          "Gagal membuat akun autentikasi admin di Supabase.",
      },
      { status: 400 }
    );
  }

  const { data: adminRow, error: insertError } = await supabase
    .from("admin_users")
    .insert({
      auth_user_id: createdAuth.user.id,
      email,
      full_name: fullName || null,
      role,
      is_active: true,
    })
    .select("id, auth_user_id, email, full_name, role, is_active, created_at")
    .single();

  if (insertError) {
    // Rollback auth user if DB insert fails
    await supabase.auth.admin.deleteUser(createdAuth.user.id);
    return NextResponse.json(
      { error: "Gagal menyimpan profil admin." },
      { status: 500 }
    );
  }

  await logAdminActivity({
    adminId: auth.admin.id,
    action: "ADMIN_USER_CREATED",
    targetId: adminRow.id,
    description: `Menambahkan akun ${role}: ${email}`,
  });

  return NextResponse.json({ user: adminRow }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdminApi("manage_admins");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json().catch(() => null);
  const id = String(body?.id || "");
  if (!id) {
    return NextResponse.json({ error: "ID admin wajib diisi." }, { status: 400 });
  }

  if (id === auth.admin.id && body?.is_active === false) {
    return NextResponse.json(
      { error: "Tidak dapat menonaktifkan akun Anda sendiri." },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = {};
  if (typeof body?.is_active === "boolean") {
    updates.is_active = body.is_active;
  }
  if (body?.role && VALID_ROLES.includes(body.role)) {
    updates.role = body.role;
  }

  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .from("admin_users")
    .update(updates)
    .eq("id", id)
    .select("id, auth_user_id, email, full_name, role, is_active, created_at")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Gagal memperbarui akun admin." },
      { status: 500 }
    );
  }

  await logAdminActivity({
    adminId: auth.admin.id,
    action: "ADMIN_USER_UPDATED",
    targetId: id,
    description: `Memperbarui hak akses akun ${data.email}`,
    metadata: updates,
  });

  return NextResponse.json({ user: data });
}

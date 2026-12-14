import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi, logAdminActivity } from "@/lib/auth";
import { dbOne, dbQuery } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import type { AdminRole, AdminUserRecord } from "@/types/database";

export const dynamic = "force-dynamic";

const VALID_ROLES: AdminRole[] = ["super_admin", "moderator", "operator"];
const SAFE_COLUMNS = "id, email, full_name, role, is_active, created_at";

export async function GET() {
  const auth = await requireAdminApi("manage_admins");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const data = await dbQuery<AdminUserRecord>(
    `SELECT ${SAFE_COLUMNS}
     FROM public.admin_users
     ORDER BY created_at ASC`
  );

  return NextResponse.json({ users: data });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi("manage_admins");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json().catch(() => null);
  const email = String(body?.email || "").trim().toLowerCase();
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

  const existing = await dbOne<{ id: string }>(
    `SELECT id FROM public.admin_users WHERE email = $1`,
    [email]
  );
  if (existing) {
    return NextResponse.json(
      { error: "Email sudah terdaftar sebagai akun admin." },
      { status: 400 }
    );
  }

  const passwordHash = await hashPassword(password);
  const adminRow = await dbOne<AdminUserRecord>(
    `INSERT INTO public.admin_users (email, password_hash, full_name, role, is_active)
     VALUES ($1, $2, $3, $4, true)
     RETURNING ${SAFE_COLUMNS}`,
    [email, passwordHash, fullName || null, role]
  );

  if (!adminRow) {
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

  const setClauses: string[] = [];
  const params: unknown[] = [];
  const changedFields: string[] = [];

  if (typeof body?.is_active === "boolean") {
    params.push(body.is_active);
    setClauses.push(`is_active = $${params.length}`);
    changedFields.push("is_active");
  }
  if (body?.role && VALID_ROLES.includes(body.role)) {
    params.push(body.role);
    setClauses.push(`role = $${params.length}`);
    changedFields.push("role");
  }
  if (typeof body?.password === "string" && body.password.length > 0) {
    if (body.password.length < 8) {
      return NextResponse.json(
        { error: "Password minimal 8 karakter." },
        { status: 400 }
      );
    }
    params.push(await hashPassword(body.password));
    setClauses.push(`password_hash = $${params.length}`);
    changedFields.push("password");
  }

  if (setClauses.length === 0) {
    return NextResponse.json(
      { error: "Tidak ada perubahan yang dikirim." },
      { status: 400 }
    );
  }

  params.push(id);
  const data = await dbOne<AdminUserRecord>(
    `UPDATE public.admin_users
     SET ${setClauses.join(", ")}
     WHERE id = $${params.length}
     RETURNING ${SAFE_COLUMNS}`,
    params
  );

  if (!data) {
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
    metadata: { fields: changedFields },
  });

  return NextResponse.json({ user: data });
}

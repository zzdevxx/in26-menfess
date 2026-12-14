import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { dbOne, dbQuery } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Autentikasi diperlukan." },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => null);
  const currentPassword = String(body?.currentPassword || "");
  const newPassword = String(body?.newPassword || "");

  if (newPassword.length < 8) {
    return NextResponse.json(
      { error: "Password baru minimal 8 karakter." },
      { status: 400 }
    );
  }

  const row = await dbOne<{ password_hash: string }>(
    `SELECT password_hash FROM public.admin_users WHERE id = $1`,
    [admin.id]
  );
  if (!row) {
    return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
  }

  const valid = await verifyPassword(currentPassword, row.password_hash);
  if (!valid) {
    return NextResponse.json(
      { error: "Password saat ini tidak cocok." },
      { status: 400 }
    );
  }

  const passwordHash = await hashPassword(newPassword);
  await dbQuery(
    `UPDATE public.admin_users SET password_hash = $1 WHERE id = $2`,
    [passwordHash, admin.id]
  );

  return NextResponse.json({ success: true });
}

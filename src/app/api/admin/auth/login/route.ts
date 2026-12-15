import { NextRequest, NextResponse } from "next/server";
import { dbOne, dbQuery, isDbConfigured } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createSessionToken, setSessionCookie } from "@/lib/session";
import { hashForRateLimit } from "@/lib/validation";
import type { AdminUserRecord } from "@/types/database";

export const dynamic = "force-dynamic";

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") || "unknown";
}

export async function POST(req: NextRequest) {
  if (!isDbConfigured()) {
    return NextResponse.json(
      { error: "Database belum terhubung pada server." },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => null);
  const email = String(body?.email || "").trim().toLowerCase();
  const password = String(body?.password || "");

  if (!email || !password) {
    return NextResponse.json(
      { error: "Username dan password wajib diisi." },
      { status: 400 }
    );
  }

  // Brute-force guard: max 10 attempts per 5 minutes per IP+email bucket.
  try {
    const bucket = hashForRateLimit(`login:${getClientIp(req)}:${email}`);
    const attemptHash = hashForRateLimit(`attempt:${Date.now()}:${Math.random()}`);
    const rows = await dbQuery<{ allowed: boolean; retry_after_seconds: number }>(
      `SELECT allowed, retry_after_seconds
       FROM public.check_and_increment_rate_limit($1, $2, $3, $4)`,
      [bucket, attemptHash, 10, 300]
    );
    if (rows[0] && !rows[0].allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan login. Coba lagi beberapa menit lagi." },
        {
          status: 429,
          headers: { "Retry-After": String(rows[0].retry_after_seconds || 60) },
        }
      );
    }
  } catch {
    // Rate-limit failure must not block legitimate login flows during DB hiccups.
  }

  const admin = await dbOne<AdminUserRecord & { password_hash: string }>(
    `SELECT id, email, full_name, role, is_active, created_at, password_hash
     FROM public.admin_users
     WHERE email = $1`,
    [email]
  );

  if (!admin || !admin.is_active) {
    return NextResponse.json(
      { error: "Username atau password salah, atau akun tidak aktif." },
      { status: 401 }
    );
  }

  const valid = await verifyPassword(password, admin.password_hash);
  if (!valid) {
    return NextResponse.json(
      { error: "Username atau password salah, atau akun tidak aktif." },
      { status: 401 }
    );
  }

  const token = await createSessionToken(admin.id, admin.role);
  await setSessionCookie(token);

  const safeAdmin: AdminUserRecord = {
    id: admin.id,
    email: admin.email,
    full_name: admin.full_name,
    role: admin.role,
    is_active: admin.is_active,
    created_at: admin.created_at,
  };
  return NextResponse.json({ admin: safeAdmin });
}

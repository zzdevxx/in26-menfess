import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Akun belum terdaftar sebagai Tim Multimedia aktif." },
      { status: 403 }
    );
  }
  return NextResponse.json({ admin });
}

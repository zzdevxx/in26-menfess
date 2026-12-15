import { NextRequest, NextResponse } from "next/server";
import { getThreadPage } from "@/lib/public-messages";
import { isUuid } from "@/lib/validation";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!isUuid(id)) {
      return NextResponse.json({ error: "ID pesan tidak valid." }, { status: 400 });
    }

    const thread = await getThreadPage(
      id,
      req.nextUrl.searchParams.get("cursor")
    );
    if (!thread) {
      return NextResponse.json(
        { error: "Pesan tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json(thread, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memuat pesan." },
      { status: 500 }
    );
  }
}

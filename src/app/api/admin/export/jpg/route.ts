import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi, logAdminActivity } from "@/lib/auth";
import { dbOne } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * JPEG rendering happens in the operator browser (see lib/export-jpg-client).
 * This endpoint only records the export in the activity log.
 */
export async function POST(req: NextRequest) {
  const auth = await requireAdminApi("export_jpg");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json().catch(() => null);
  const messageId = String(body?.messageId || "");
  const fileName = String(body?.fileName || "").slice(0, 120);
  const senderMode = String(body?.senderMode || "auto");

  if (!messageId) {
    return NextResponse.json(
      { error: "Parameter messageId wajib diisi." },
      { status: 400 }
    );
  }

  const msg = await dbOne<{ id: string; status: string }>(
    `SELECT id, status FROM public.messages
     WHERE id = $1 AND deleted_at IS NULL`,
    [messageId]
  );

  if (!msg) {
    return NextResponse.json(
      { error: "Pesan tidak ditemukan." },
      { status: 404 }
    );
  }

  if (!["APPROVED", "DRAWN", "READ"].includes(msg.status)) {
    return NextResponse.json(
      {
        error:
          "Keamanan: Pesan yang belum disetujui (PENDING/FLAGGED/REJECTED) tidak boleh diekspor.",
      },
      { status: 400 }
    );
  }

  await logAdminActivity({
    adminId: auth.admin.id,
    action: "EXPORT_JPG",
    targetId: msg.id,
    description: `Mengekspor gambar JPG 2400×720 (${fileName})`,
    metadata: { fileName, senderMode },
  });

  return NextResponse.json({ success: true });
}

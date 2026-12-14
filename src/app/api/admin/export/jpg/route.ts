import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi, logAdminActivity } from "@/lib/auth";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { getSiteSettings } from "@/lib/settings";
import { renderMenfessJpg2400x720 } from "@/lib/export-jpg";
import type { ExportSenderMode } from "@/types/database";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdminApi("export_jpg");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const sp = req.nextUrl.searchParams;
  const messageId = sp.get("messageId") || "";
  const rawMode = sp.get("senderMode") || "auto";
  const download = sp.get("download") === "1";

  if (!messageId) {
    return NextResponse.json(
      { error: "Parameter messageId wajib diisi." },
      { status: 400 }
    );
  }

  const supabase = createServiceRoleClient();
  const [{ data: msg, error: msgError }, { data: dh }, settings] =
    await Promise.all([
      supabase
        .from("messages")
        .select("*")
        .eq("id", messageId)
        .is("deleted_at", null)
        .maybeSingle(),
      supabase
        .from("draw_history")
        .select("draw_number")
        .eq("message_id", messageId)
        .not("confirmed_at", "is", null)
        .is("cancelled_at", null)
        .maybeSingle(),
      getSiteSettings(),
    ]);

  if (msgError || !msg) {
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

  let senderMode: ExportSenderMode;
  if (rawMode === "sender" || rawMode === "anonymous" || rawMode === "hidden") {
    senderMode = rawMode;
  } else {
    senderMode = msg.is_anonymous ? "anonymous" : "sender";
  }

  const jpgBuffer = await renderMenfessJpg2400x720({
    eventName: settings.event_name,
    drawNumber: dh?.draw_number ?? null,
    recipientName: msg.recipient_name,
    senderName: msg.sender_name,
    isAnonymous: msg.is_anonymous,
    message: msg.message,
    senderMode,
    anonymousLabel: settings.anonymous_label,
  });

  const prefix = settings.export_prefix || "menfess-";
  const suffix = dh?.draw_number
    ? String(dh.draw_number).padStart(3, "0")
    : msg.id.slice(0, 6);
  const fileName = `${prefix}${suffix}.jpg`;

  if (download) {
    await logAdminActivity({
      adminId: auth.admin.id,
      action: "EXPORT_JPG",
      targetId: msg.id,
      description: `Mengekspor gambar JPG 2400×720 (${fileName})`,
      metadata: { fileName, senderMode },
    });
  }

  return new NextResponse(new Uint8Array(jpgBuffer), {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Disposition": `${
        download ? "attachment" : "inline"
      }; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}

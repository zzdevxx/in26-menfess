import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi, logAdminActivity } from "@/lib/auth";
import { dbOne, dbQuery } from "@/lib/db";
import { getSiteSettings } from "@/lib/settings";
import type { MessageRecord, PresentationState } from "@/types/database";

export const dynamic = "force-dynamic";

interface CandidateRow {
  id: string;
  message_id: string;
  draw_number: number | null;
  drawn_at: string;
  read_at: string | null;
  message: Record<string, unknown> | null;
}

export async function GET() {
  const auth = await requireAdminApi("manage_presentation");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [state, candidates] = await Promise.all([
    dbOne<PresentationState>(
      `SELECT * FROM public.presentation_state WHERE id = 1`
    ),
    dbQuery<CandidateRow>(
      `SELECT dh.id, dh.message_id, dh.draw_number, dh.drawn_at, dh.read_at,
              jsonb_build_object(
                'id', m.id,
                'sender_name', m.sender_name,
                'is_anonymous', m.is_anonymous,
                'recipient_name', m.recipient_name,
                'message', m.message,
                'status', m.status
              ) AS message
       FROM public.draw_history dh
       JOIN public.messages m ON m.id = dh.message_id
       WHERE dh.confirmed_at IS NOT NULL
         AND dh.cancelled_at IS NULL
       ORDER BY dh.draw_number DESC
       LIMIT 100`
    ),
  ]);

  return NextResponse.json({
    state,
    candidates,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi("manage_presentation");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json().catch(() => null);
  const action = String(body?.action || "");
  const settings = await getSiteSettings();

  if (action === "clear") {
    const data = await dbOne<PresentationState>(
      `UPDATE public.presentation_state
       SET is_published = false, updated_by = $1
       WHERE id = 1
       RETURNING *`,
      [auth.admin.id]
    );

    await logAdminActivity({
      adminId: auth.admin.id,
      action: "PRESENTATION_CLEARED",
      description: "Mengembalikan layar videotron ke mode standby",
    });

    return NextResponse.json({ state: data });
  }

  if (action === "publish") {
    const messageId = String(body?.messageId || "");
    if (!messageId) {
      return NextResponse.json(
        { error: "messageId wajib disertakan." },
        { status: 400 }
      );
    }

    const msg = await dbOne<MessageRecord>(
      `SELECT * FROM public.messages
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
        { error: "Hanya pesan yang sudah disetujui yang dapat ditayangkan." },
        { status: 400 }
      );
    }

    const dh = await dbOne<{ draw_number: number | null }>(
      `SELECT draw_number
       FROM public.draw_history
       WHERE message_id = $1
         AND confirmed_at IS NOT NULL
         AND cancelled_at IS NULL`,
      [messageId]
    );

    const drawNumber =
      typeof body?.drawNumber === "number"
        ? body.drawNumber
        : dh?.draw_number ?? null;

    const senderDisplay = msg.is_anonymous
      ? settings.anonymous_label || "Anonymous"
      : msg.sender_name;

    const showDrawNumber =
      typeof body?.showDrawNumber === "boolean"
        ? body.showDrawNumber
        : settings.presentation_show_draw_number;

    const updated = await dbOne<PresentationState>(
      `UPDATE public.presentation_state
       SET active_message_id = $1,
           draw_number = $2,
           recipient_name = $3,
           sender_display = $4,
           message_text = $5,
           is_published = true,
           show_draw_number = $6,
           updated_by = $7
       WHERE id = 1
       RETURNING *`,
      [
        msg.id,
        drawNumber,
        msg.recipient_name,
        senderDisplay,
        msg.message,
        showDrawNumber,
        auth.admin.id,
      ]
    );

    await logAdminActivity({
      adminId: auth.admin.id,
      action: "PRESENTATION_PUBLISHED",
      targetId: msg.id,
      description: `Menayangkan pesan untuk ${msg.recipient_name} ke videotron`,
      metadata: { drawNumber },
    });

    return NextResponse.json({ state: updated });
  }

  return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });
}

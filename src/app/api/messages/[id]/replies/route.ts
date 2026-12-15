import { NextRequest, NextResponse } from "next/server";
import { dbOne, dbQuery, isDbConfigured } from "@/lib/db";
import { getSiteSettings } from "@/lib/settings";
import { evaluateMessageModeration } from "@/lib/moderation";
import { getClientIp, getDeviceId } from "@/lib/request";
import {
  hashForRateLimit,
  isUuid,
  validateReplyPayload,
} from "@/lib/validation";

interface RateLimitRow {
  allowed: boolean;
  reason: string | null;
  retry_after_seconds: number;
}

interface InsertedReplyRow {
  id: string;
  status: "APPROVED" | "FLAGGED";
  created_at: string;
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const contentLength = Number(req.headers.get("content-length") || "0");
    if (contentLength > 8_192) {
      return NextResponse.json(
        { error: "Ukuran permintaan terlalu besar." },
        { status: 413 }
      );
    }

    if (!isDbConfigured()) {
      return NextResponse.json(
        { error: "Database belum terhubung. Hubungi panitia." },
        { status: 503 }
      );
    }

    const { id } = await context.params;
    if (!isUuid(id)) {
      return NextResponse.json({ error: "ID pesan tidak valid." }, { status: 400 });
    }

    const body = await req.json().catch(() => null);
    const validated = validateReplyPayload(body);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const parent = await dbOne<{ id: string; recipient_name: string }>(
      `SELECT id, recipient_name
         FROM public.messages
        WHERE id = $1 AND status = 'APPROVED' AND deleted_at IS NULL`,
      [id]
    );
    if (!parent) {
      return NextResponse.json(
        { error: "Pesan yang dibalas tidak tersedia." },
        { status: 404 }
      );
    }

    const deviceId = getDeviceId(body);
    const limiterKey = hashForRateLimit(
      `reply:${getClientIp(req)}:${deviceId || "no-device"}`
    );
    const replyHash = hashForRateLimit(
      `${id}:${validated.data.message.toLowerCase()}`
    );
    const maxReplies = deviceId ? 5 : 20;

    const rateRows = await dbQuery<RateLimitRow>(
      `SELECT * FROM public.check_and_increment_rate_limit($1, $2, $3, $4)`,
      [limiterKey, replyHash, maxReplies, 300]
    );
    const rateResult = rateRows[0];
    if (rateResult && !rateResult.allowed) {
      return NextResponse.json(
        {
          error:
            rateResult.reason ||
            "Terlalu banyak reply. Coba lagi sebentar lagi.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateResult.retry_after_seconds || 60),
          },
        }
      );
    }

    const settings = await getSiteSettings();
    const moderation = evaluateMessageModeration({
      senderName: validated.data.senderName,
      recipientName: "",
      message: validated.data.message,
      customBlockedWords: settings.custom_blocked_words,
      autoModerationEnabled: settings.auto_moderation_enabled,
    });

    const inserted = await dbOne<InsertedReplyRow>(
      `INSERT INTO public.message_replies (
         message_id, sender_name, message, status,
         moderation_reason, moderation_metadata
       )
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       RETURNING id, status, created_at`,
      [
        id,
        validated.data.senderName,
        validated.data.message,
        moderation.initialStatus,
        moderation.flagged ? moderation.reasons.join("; ") : null,
        JSON.stringify(moderation.metadata),
      ]
    );

    if (!inserted) {
      return NextResponse.json(
        { error: "Gagal menyimpan reply. Coba lagi." },
        { status: 500 }
      );
    }

    if (moderation.flagged) {
      await dbQuery(
        `INSERT INTO public.activity_logs (admin_id, action, target_id, description, metadata)
         VALUES ($1, $2, $3, $4, $5::jsonb)`,
        [
          null,
          "AUTO_MODERATION_FLAGGED",
          inserted.id,
          `Filter otomatis menandai reply untuk pesan ${id}: ${moderation.reasons.join(", ")}`,
          JSON.stringify(moderation.metadata),
        ]
      );
    }

    return NextResponse.json(
      {
        success: true,
        hidden: inserted.status !== "APPROVED",
        reply: {
          id: inserted.id,
          sender_name: validated.data.senderName,
          message: validated.data.message,
          created_at: inserted.created_at,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server saat memproses reply." },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/settings";
import { dbOne, dbQuery, isDbConfigured } from "@/lib/db";
import {
  hashForRateLimit,
  validateMenfessPayload,
} from "@/lib/validation";
import { evaluateMessageModeration } from "@/lib/moderation";
import { getDeviceId, getClientIp } from "@/lib/request";
import { getWallPage } from "@/lib/public-messages";

export async function GET(req: NextRequest) {
  try {
    const page = await getWallPage(req.nextUrl.searchParams.get("cursor"));
    return NextResponse.json(page, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memuat dinding pesan." },
      { status: 500 }
    );
  }
}

interface RateLimitRow {
  allowed: boolean;
  reason: string | null;
  retry_after_seconds: number;
}

interface InsertedMessageRow {
  id: string;
  status: string;
  created_at: string;
}

export async function POST(req: NextRequest) {
  try {
    const contentLength = Number(req.headers.get("content-length") || "0");
    if (contentLength > 16_384) {
      return NextResponse.json(
        { error: "Ukuran permintaan terlalu besar." },
        { status: 413 }
      );
    }

    if (!isDbConfigured()) {
      return NextResponse.json(
        {
          error:
            "Database belum terhubung. Hubungi panitia untuk melengkapi konfigurasi server.",
        },
        { status: 503 }
      );
    }

    const body = await req.json().catch(() => null);
    const clientRequestId =
      typeof body?.clientRequestId === "string"
        ? body.clientRequestId.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64)
        : "";

    // Idempotency: a retried send (lost response, timeout, offline outbox)
    // returns the first result instead of creating a duplicate message.
    if (clientRequestId.length >= 8) {
      const existing = await dbOne<InsertedMessageRow>(
        `SELECT id, status, created_at FROM public.messages WHERE client_request_id = $1`,
        [clientRequestId]
      );
      if (existing) {
        return NextResponse.json(
          {
            success: true,
            messageId: existing.id,
            status: existing.status,
            duplicate: true,
          },
          { status: 200 }
        );
      }
    }

    const settings = await getSiteSettings();

    const validated = validateMenfessPayload(body, {
      maxMessageLength: settings.max_message_length,
    });

    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const { senderName, recipientName, message } = validated.data;

    // Rate limit per device, not per IP: a venue Wi-Fi puts every phone behind
    // one public address, and an IP-only bucket would lock the whole crowd out.
    const deviceId = getDeviceId(body);
    const limiterKey = hashForRateLimit(
      `${getClientIp(req)}:${deviceId || "no-device"}`
    );
    const msgHash = hashForRateLimit(
      `${recipientName.toLowerCase()}::${message.toLowerCase()}`
    );
    const maxSubmissions = deviceId ? 10 : 40;

    const rateRows = await dbQuery<RateLimitRow>(
      `SELECT * FROM public.check_and_increment_rate_limit($1, $2, $3, $4)`,
      [limiterKey, msgHash, maxSubmissions, 300]
    );

    const rateResult = rateRows[0];
    if (rateResult && !rateResult.allowed) {
      return NextResponse.json(
        {
          error:
            rateResult.reason ||
            "Terlalu banyak pengiriman. Silakan coba lagi sebentar.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateResult.retry_after_seconds || 60),
          },
        }
      );
    }

    // Layer 1: Automatic Filter & Normalization
    const moderation = evaluateMessageModeration({
      senderName,
      recipientName,
      message,
      customBlockedWords: settings.custom_blocked_words,
      autoModerationEnabled: settings.auto_moderation_enabled,
    });

    const inserted = await (async () => {
      try {
        return await dbOne<InsertedMessageRow>(
          `INSERT INTO public.messages (
             sender_name, is_anonymous, recipient_name, message, status,
             moderation_reason, moderation_metadata, client_request_id
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)
           RETURNING id, status, created_at`,
          [
            senderName,
            false,
            recipientName,
            message,
            moderation.initialStatus,
            moderation.flagged ? moderation.reasons.join("; ") : null,
            JSON.stringify(moderation.metadata),
            clientRequestId.length >= 8 ? clientRequestId : null,
          ]
        );
      } catch (err) {
        // Unique-index race: another retry inserted first. Return that row.
        if (clientRequestId.length >= 8) {
          const existing = await dbOne<InsertedMessageRow>(
            `SELECT id, status, created_at FROM public.messages WHERE client_request_id = $1`,
            [clientRequestId]
          );
          if (existing) {
            return {
              ...existing,
              duplicate: true,
            } as InsertedMessageRow & { duplicate?: boolean };
          }
        }
        throw err;
      }
    })();

    if (!inserted) {
      return NextResponse.json(
        { error: "Gagal menyimpan pesan ke database. Silakan coba lagi." },
        { status: 500 }
      );
    }

    // Audit log for auto-flagged messages
    if (moderation.flagged) {
      await dbQuery(
        `INSERT INTO public.activity_logs (admin_id, action, target_id, description, metadata)
         VALUES ($1, $2, $3, $4, $5::jsonb)`,
        [
          null,
          "AUTO_MODERATION_FLAGGED",
          inserted.id,
          `Filter otomatis menandai pesan untuk ${recipientName}: ${moderation.reasons.join(", ")}`,
          JSON.stringify(moderation.metadata),
        ]
      );
    }

    return NextResponse.json(
      {
        success: true,
        messageId: inserted.id,
        status: inserted.status,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server saat memproses pesan." },
      { status: 500 }
    );
  }
}

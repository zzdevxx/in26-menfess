import { NextRequest, NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/settings";
import {
  createServiceRoleClient,
  isServiceRoleConfigured,
} from "@/lib/supabase/admin";
import {
  hashForRateLimit,
  validateMenfessPayload,
} from "@/lib/validation";
import { evaluateMessageModeration } from "@/lib/moderation";

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return req.headers.get("x-real-ip") || "unknown";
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

    if (!isServiceRoleConfigured()) {
      return NextResponse.json(
        {
          error:
            "Database belum terhubung. Hubungi panitia untuk melengkapi konfigurasi Supabase.",
        },
        { status: 503 }
      );
    }

    const body = await req.json().catch(() => null);
    const settings = await getSiteSettings();

    const validated = validateMenfessPayload(body, {
      maxMessageLength: settings.max_message_length,
      allowAnonymous: settings.allow_anonymous,
      anonymousLabel: settings.anonymous_label,
    });

    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const { senderName, isAnonymous, recipientName, message } = validated.data;
    const supabase = createServiceRoleClient();

    // Server-side Rate Limiting & duplicate spam protection
    const ipHash = hashForRateLimit(getClientIp(req));
    const msgHash = hashForRateLimit(
      `${recipientName.toLowerCase()}::${message.toLowerCase()}`
    );

    const { data: rateRows, error: rateError } = await supabase.rpc(
      "check_and_increment_rate_limit",
      {
        p_ip_hash: ipHash,
        p_msg_hash: msgHash,
        p_max_requests: 10,
        p_window_seconds: 300,
      }
    );

    if (!rateError && Array.isArray(rateRows) && rateRows[0]) {
      const rateResult = rateRows[0] as {
        allowed: boolean;
        reason: string | null;
        retry_after_seconds: number;
      };
      if (!rateResult.allowed) {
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
    }

    // Layer 1: Automatic Filter & Normalization
    const moderation = evaluateMessageModeration({
      senderName,
      recipientName,
      message,
      customBlockedWords: settings.custom_blocked_words,
      autoModerationEnabled: settings.auto_moderation_enabled,
    });

    const { data: inserted, error: insertError } = await supabase
      .from("messages")
      .insert({
        sender_name: senderName,
        is_anonymous: isAnonymous,
        recipient_name: recipientName,
        message,
        status: moderation.initialStatus,
        moderation_reason: moderation.flagged
          ? moderation.reasons.join("; ")
          : null,
        moderation_metadata: moderation.metadata,
      })
      .select("id, status, created_at")
      .single();

    if (insertError || !inserted) {
      return NextResponse.json(
        { error: "Gagal menyimpan pesan ke database. Silakan coba lagi." },
        { status: 500 }
      );
    }

    // Audit log for auto-flagged messages
    if (moderation.flagged) {
      await supabase.from("activity_logs").insert({
        admin_id: null,
        action: "AUTO_MODERATION_FLAGGED",
        target_id: inserted.id,
        description: `Filter otomatis menandai pesan untuk ${recipientName}: ${moderation.reasons.join(", ")}`,
        metadata: moderation.metadata,
      });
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

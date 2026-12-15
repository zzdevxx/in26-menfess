import { NextRequest, NextResponse } from "next/server";
import { dbOne, dbQuery, isDbConfigured } from "@/lib/db";
import { getClientIp, getDeviceId } from "@/lib/request";
import { hashForRateLimit, isUuid } from "@/lib/validation";

interface RateLimitRow {
  allowed: boolean;
  reason: string | null;
  retry_after_seconds: number;
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!isDbConfigured()) {
      return NextResponse.json(
        { error: "Database belum terhubung." },
        { status: 503 }
      );
    }

    const { id } = await context.params;
    if (!isUuid(id)) {
      return NextResponse.json({ error: "ID pesan tidak valid." }, { status: 400 });
    }

    const body = await req.json().catch(() => null);
    const raw = (body ?? {}) as Record<string, unknown>;
    const replyId = typeof raw.replyId === "string" ? raw.replyId : "";
    const reason =
      typeof raw.reason === "string" ? raw.reason.trim().slice(0, 200) : "";

    if (replyId && !isUuid(replyId)) {
      return NextResponse.json({ error: "ID reply tidak valid." }, { status: 400 });
    }

    const deviceId = getDeviceId(body);
    const limiterKey = hashForRateLimit(
      `report:${getClientIp(req)}:${deviceId || "no-device"}`
    );

    const rateRows = await dbQuery<RateLimitRow>(
      `SELECT * FROM public.check_and_increment_rate_limit($1, $2, $3, $4)`,
      [limiterKey, hashForRateLimit(`${id}:${replyId}`), 5, 300]
    );
    const rateResult = rateRows[0];
    if (rateResult && !rateResult.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak laporan. Coba lagi nanti." },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateResult.retry_after_seconds || 60),
          },
        }
      );
    }

    const target = replyId
      ? await dbOne<{ id: string }>(
          `UPDATE public.message_replies
              SET report_count = report_count + 1, last_reported_at = now()
            WHERE id = $1 AND message_id = $2
              AND status = 'APPROVED' AND deleted_at IS NULL
            RETURNING id`,
          [replyId, id]
        )
      : await dbOne<{ id: string }>(
          `UPDATE public.messages
              SET report_count = report_count + 1, last_reported_at = now()
            WHERE id = $1 AND status = 'APPROVED' AND deleted_at IS NULL
            RETURNING id`,
          [id]
        );

    if (!target) {
      return NextResponse.json(
        { error: "Konten yang dilaporkan tidak ditemukan." },
        { status: 404 }
      );
    }

    await dbQuery(
      `INSERT INTO public.activity_logs (admin_id, action, target_id, description, metadata)
       VALUES ($1, $2, $3, $4, $5::jsonb)`,
      [
        null,
        "PUBLIC_REPORT",
        target.id,
        replyId
          ? `Jemaat melaporkan reply pada pesan ${id}`
          : `Jemaat melaporkan pesan ${id}`,
        JSON.stringify({ replyId: replyId || null, reason }),
      ]
    );

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengirim laporan." },
      { status: 500 }
    );
  }
}

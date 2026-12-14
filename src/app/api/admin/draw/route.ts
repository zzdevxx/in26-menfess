import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { dbOne, dbQuery } from "@/lib/db";

export const dynamic = "force-dynamic";

interface CountRow {
  count: number;
}

interface ReservationRow {
  id: string;
  message: Record<string, unknown> | null;
}

interface RecentDrawRow {
  id: string;
  message_id: string;
  draw_number: number | null;
  drawn_at: string;
  read_at: string | null;
  message: Record<string, unknown> | null;
}

function pgErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message.split("\n")[0].slice(0, 300);
  }
  return fallback;
}

export async function GET() {
  const auth = await requireAdminApi("run_draw");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [countRow, reservation, recentDraws] = await Promise.all([
    dbOne<CountRow>(
      `SELECT count(*)::int AS count
       FROM public.messages
       WHERE status = 'APPROVED' AND deleted_at IS NULL`
    ),
    dbOne<ReservationRow>(
      `SELECT dh.id,
              jsonb_build_object(
                'id', m.id,
                'sender_name', m.sender_name,
                'is_anonymous', m.is_anonymous,
                'recipient_name', m.recipient_name,
                'message', m.message,
                'status', m.status,
                'created_at', m.created_at
              ) AS message
       FROM public.draw_history dh
       JOIN public.messages m ON m.id = dh.message_id
       WHERE dh.drawn_by = $1
         AND dh.confirmed_at IS NULL
         AND dh.cancelled_at IS NULL
       ORDER BY dh.drawn_at DESC
       LIMIT 1`,
      [auth.admin.id]
    ),
    dbQuery<RecentDrawRow>(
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
       LIMIT 8`
    ),
  ]);

  const activeReservation = reservation
    ? { drawId: reservation.id, message: reservation.message }
    : null;

  return NextResponse.json({
    availableCount: countRow?.count ?? 0,
    activeReservation,
    recentDraws,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminApi("run_draw");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json().catch(() => null);
  const action = String(body?.action || "");

  if (action === "reserve") {
    try {
      const rows = await dbQuery<{
        draw_id: string;
        message_id: string;
        sender_name: string;
        is_anonymous: boolean;
        recipient_name: string;
        message: string;
        created_at: string;
      }>(
        `SELECT * FROM public.reserve_random_draw($1)`,
        [auth.admin.id]
      );
      const row = rows[0];
      if (!row) {
        return NextResponse.json(
          { error: "Tidak ada pesan APPROVED yang tersedia untuk diundi." },
          { status: 400 }
        );
      }
      return NextResponse.json({
        drawId: row.draw_id,
        candidate: {
          id: row.message_id,
          sender_name: row.sender_name,
          is_anonymous: row.is_anonymous,
          recipient_name: row.recipient_name,
          message: row.message,
          created_at: row.created_at,
        },
      });
    } catch (error) {
      return NextResponse.json(
        {
          error: pgErrorMessage(
            error,
            "Tidak ada pesan APPROVED yang tersedia untuk diundi."
          ),
        },
        { status: 400 }
      );
    }
  }

  if (action === "confirm") {
    const drawId = String(body?.drawId || "");
    if (!drawId) {
      return NextResponse.json(
        { error: "drawId diperlukan untuk konfirmasi." },
        { status: 400 }
      );
    }

    try {
      const rows = await dbQuery<Record<string, unknown>>(
        `SELECT * FROM public.confirm_random_draw($1, $2)`,
        [drawId, auth.admin.id]
      );
      if (!rows[0]) {
        return NextResponse.json(
          { error: "Gagal mengonfirmasi hasil Draw." },
          { status: 400 }
        );
      }
      return NextResponse.json({ confirmed: rows[0] });
    } catch (error) {
      return NextResponse.json(
        { error: pgErrorMessage(error, "Gagal mengonfirmasi hasil Draw.") },
        { status: 400 }
      );
    }
  }

  if (action === "cancel") {
    const drawId = String(body?.drawId || "");
    if (!drawId) {
      return NextResponse.json(
        { error: "drawId diperlukan untuk pembatalan." },
        { status: 400 }
      );
    }

    try {
      const rows = await dbQuery<{ result: boolean }>(
        `SELECT public.cancel_random_draw($1, $2) AS result`,
        [drawId, auth.admin.id]
      );
      return NextResponse.json({ cancelled: Boolean(rows[0]?.result) });
    } catch (error) {
      return NextResponse.json(
        { error: pgErrorMessage(error, "Gagal membatalkan pilihan Draw.") },
        { status: 400 }
      );
    }
  }

  if (action === "mark_read") {
    const messageId = String(body?.messageId || "");
    if (!messageId) {
      return NextResponse.json(
        { error: "messageId diperlukan." },
        { status: 400 }
      );
    }

    try {
      const rows = await dbQuery<{ result: string }>(
        `SELECT public.mark_draw_as_read($1, $2) AS result`,
        [messageId, auth.admin.id]
      );
      return NextResponse.json({ readAt: rows[0]?.result ?? null });
    } catch (error) {
      return NextResponse.json(
        {
          error: pgErrorMessage(
            error,
            "Gagal menandai pesan sebagai READ."
          ),
        },
        { status: 400 }
      );
    }
  }

  return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });
}

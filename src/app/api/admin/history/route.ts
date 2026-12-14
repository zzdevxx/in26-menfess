import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import type { MessageRecord } from "@/types/database";

export const dynamic = "force-dynamic";

interface HistoryRow {
  id: string;
  message_id: string;
  drawn_by: string | null;
  draw_number: number | null;
  drawn_at: string;
  confirmed_at: string | null;
  read_at: string | null;
  cancelled_at: string | null;
  message: MessageRecord | null;
  operator: { id: string; email: string; full_name: string | null } | null;
}

export async function GET(req: NextRequest) {
  const auth = await requireAdminApi("view_draw_history");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const sp = req.nextUrl.searchParams;
  const readFilter = sp.get("readStatus") || "all";
  const date = sp.get("date") || "";
  const search = (sp.get("search") || "").trim().toLowerCase();

  const conditions: string[] = [
    "dh.confirmed_at IS NOT NULL",
    "dh.cancelled_at IS NULL",
  ];
  const params: unknown[] = [];

  if (readFilter === "read") {
    conditions.push("dh.read_at IS NOT NULL");
  } else if (readFilter === "unread") {
    conditions.push("dh.read_at IS NULL");
  }

  if (date) {
    params.push(`${date}T00:00:00.000Z`, `${date}T23:59:59.999Z`);
    conditions.push(
      `dh.drawn_at >= $${params.length - 1} AND dh.drawn_at <= $${params.length}`
    );
  }

  const data = await dbQuery<HistoryRow>(
    `SELECT dh.id, dh.message_id, dh.drawn_by, dh.draw_number, dh.drawn_at,
            dh.confirmed_at, dh.read_at, dh.cancelled_at,
            jsonb_build_object(
              'id', m.id,
              'sender_name', m.sender_name,
              'is_anonymous', m.is_anonymous,
              'recipient_name', m.recipient_name,
              'message', m.message,
              'status', m.status
            ) AS message,
            CASE WHEN au.id IS NULL THEN NULL::jsonb
                 ELSE jsonb_build_object(
                   'id', au.id, 'email', au.email, 'full_name', au.full_name
                 )
            END AS operator
     FROM public.draw_history dh
     JOIN public.messages m ON m.id = dh.message_id
     LEFT JOIN public.admin_users au ON au.id = dh.drawn_by
     WHERE ${conditions.join(" AND ")}
     ORDER BY dh.draw_number DESC
     LIMIT 500`,
    params
  );

  let items = data;

  if (search) {
    items = items.filter((item) => {
      const msg = item.message;
      const numStr = String(item.draw_number ?? "").padStart(3, "0");
      return (
        numStr.includes(search) ||
        (msg?.recipient_name || "").toLowerCase().includes(search) ||
        (msg?.sender_name || "").toLowerCase().includes(search) ||
        (msg?.message || "").toLowerCase().includes(search)
      );
    });
  }

  return NextResponse.json({ history: items });
}

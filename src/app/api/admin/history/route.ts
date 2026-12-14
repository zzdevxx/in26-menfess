import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import type { MessageRecord } from "@/types/database";

export const dynamic = "force-dynamic";

interface RawDrawHistoryRow {
  id: string;
  message_id: string;
  drawn_by: string | null;
  draw_number: number;
  drawn_at: string;
  confirmed_at: string | null;
  read_at: string | null;
  cancelled_at: string | null;
  message: MessageRecord | MessageRecord[] | null;
  operator:
    | { id: string; email: string; full_name: string | null }
    | Array<{ id: string; email: string; full_name: string | null }>
    | null;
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

  const supabase = createServiceRoleClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let query: any = supabase
    .from("draw_history")
    .select(
      "id, message_id, drawn_by, draw_number, drawn_at, confirmed_at, read_at, cancelled_at, message:messages(id, sender_name, is_anonymous, recipient_name, message, status), operator:admin_users(id, email, full_name)"
    )
    .not("confirmed_at", "is", null)
    .is("cancelled_at", null)
    .order("draw_number", { ascending: false });

  if (readFilter === "read") {
    query = query.not("read_at", "is", null);
  } else if (readFilter === "unread") {
    query = query.is("read_at", null);
  }

  if (date) {
    query = query
      .gte("drawn_at", `${date}T00:00:00.000Z`)
      .lte("drawn_at", `${date}T23:59:59.999Z`);
  }

  const { data, error } = (await query.limit(500)) as {
    data: RawDrawHistoryRow[] | null;
    error: unknown;
  };

  if (error) {
    return NextResponse.json(
      { error: "Gagal memuat riwayat pengundian." },
      { status: 500 }
    );
  }

  let items = (data ?? []).map((row) => ({
    ...row,
    message: Array.isArray(row.message) ? row.message[0] : row.message,
    operator: Array.isArray(row.operator) ? row.operator[0] : row.operator,
  }));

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

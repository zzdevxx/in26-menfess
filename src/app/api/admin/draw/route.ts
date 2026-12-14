import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { createServiceRoleClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminApi("run_draw");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const supabase = createServiceRoleClient();

  const [approvedCountRes, pendingRes, recentDrawsRes] = await Promise.all([
    supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("status", "APPROVED")
      .is("deleted_at", null),
    supabase
      .from("draw_history")
      .select(
        "id, message_id, drawn_by, drawn_at, expires_at, message:messages(id, sender_name, is_anonymous, recipient_name, message, status, created_at)"
      )
      .eq("drawn_by", auth.admin.id)
      .is("confirmed_at", null)
      .is("cancelled_at", null)
      .order("drawn_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("draw_history")
      .select(
        "id, message_id, draw_number, drawn_at, read_at, message:messages(id, sender_name, is_anonymous, recipient_name, message, status)"
      )
      .not("confirmed_at", "is", null)
      .is("cancelled_at", null)
      .order("draw_number", { ascending: false })
      .limit(8),
  ]);

  const activeReservation = pendingRes.data
    ? {
        drawId: pendingRes.data.id,
        message: Array.isArray(pendingRes.data.message)
          ? pendingRes.data.message[0]
          : pendingRes.data.message,
      }
    : null;

  const recentDraws = (recentDrawsRes.data ?? []).map((row) => ({
    ...row,
    message: Array.isArray(row.message) ? row.message[0] : row.message,
  }));

  return NextResponse.json({
    availableCount: approvedCountRes.count ?? 0,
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
  const supabase = createServiceRoleClient();

  if (action === "reserve") {
    const { data, error } = await supabase.rpc("reserve_random_draw", {
      p_admin_id: auth.admin.id,
    });

    if (error || !Array.isArray(data) || !data[0]) {
      return NextResponse.json(
        {
          error:
            error?.message ||
            "Tidak ada pesan APPROVED yang tersedia untuk diundi.",
        },
        { status: 400 }
      );
    }

    const row = data[0] as {
      draw_id: string;
      message_id: string;
      sender_name: string;
      is_anonymous: boolean;
      recipient_name: string;
      message: string;
      created_at: string;
    };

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
  }

  if (action === "confirm") {
    const drawId = String(body?.drawId || "");
    if (!drawId) {
      return NextResponse.json(
        { error: "drawId diperlukan untuk konfirmasi." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase.rpc("confirm_random_draw", {
      p_draw_id: drawId,
      p_admin_id: auth.admin.id,
    });

    if (error || !Array.isArray(data) || !data[0]) {
      return NextResponse.json(
        { error: error?.message || "Gagal mengonfirmasi hasil Draw." },
        { status: 400 }
      );
    }

    return NextResponse.json({ confirmed: data[0] });
  }

  if (action === "cancel") {
    const drawId = String(body?.drawId || "");
    if (!drawId) {
      return NextResponse.json(
        { error: "drawId diperlukan untuk pembatalan." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase.rpc("cancel_random_draw", {
      p_draw_id: drawId,
      p_admin_id: auth.admin.id,
    });

    if (error) {
      return NextResponse.json(
        { error: error.message || "Gagal membatalkan pilihan Draw." },
        { status: 400 }
      );
    }

    return NextResponse.json({ cancelled: Boolean(data) });
  }

  if (action === "mark_read") {
    const messageId = String(body?.messageId || "");
    if (!messageId) {
      return NextResponse.json(
        { error: "messageId diperlukan." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase.rpc("mark_draw_as_read", {
      p_message_id: messageId,
      p_admin_id: auth.admin.id,
    });

    if (error) {
      return NextResponse.json(
        { error: error.message || "Gagal menandai pesan sebagai READ." },
        { status: 400 }
      );
    }

    return NextResponse.json({ readAt: data });
  }

  return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });
}

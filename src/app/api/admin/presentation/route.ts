import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi, logAdminActivity } from "@/lib/auth";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminApi("manage_presentation");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const supabase = createServiceRoleClient();
  const [stateRes, drawnRes] = await Promise.all([
    supabase.from("presentation_state").select("*").eq("id", 1).maybeSingle(),
    supabase
      .from("draw_history")
      .select(
        "id, message_id, draw_number, drawn_at, read_at, message:messages(id, sender_name, is_anonymous, recipient_name, message, status)"
      )
      .not("confirmed_at", "is", null)
      .is("cancelled_at", null)
      .order("draw_number", { ascending: false })
      .limit(100),
  ]);

  const candidates = (drawnRes.data ?? []).map((row) => ({
    ...row,
    message: Array.isArray(row.message) ? row.message[0] : row.message,
  }));

  return NextResponse.json({
    state: stateRes.data,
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
  const supabase = createServiceRoleClient();
  const settings = await getSiteSettings();

  if (action === "clear") {
    const { data, error } = await supabase
      .from("presentation_state")
      .update({
        is_published: false,
        updated_by: auth.admin.id,
      })
      .eq("id", 1)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Gagal menghentikan tayangan videotron." },
        { status: 500 }
      );
    }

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

    const { data: msg, error: msgError } = await supabase
      .from("messages")
      .select("*")
      .eq("id", messageId)
      .is("deleted_at", null)
      .maybeSingle();

    if (msgError || !msg) {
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

    // Find draw number if drawn
    const { data: dh } = await supabase
      .from("draw_history")
      .select("draw_number")
      .eq("message_id", messageId)
      .not("confirmed_at", "is", null)
      .is("cancelled_at", null)
      .maybeSingle();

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

    const { data: updated, error: updateError } = await supabase
      .from("presentation_state")
      .update({
        active_message_id: msg.id,
        draw_number: drawNumber,
        recipient_name: msg.recipient_name,
        sender_display: senderDisplay,
        message_text: msg.message,
        is_published: true,
        show_draw_number: showDrawNumber,
        updated_by: auth.admin.id,
      })
      .eq("id", 1)
      .select("*")
      .single();

    if (updateError) {
      return NextResponse.json(
        { error: "Gagal menayangkan pesan ke videotron." },
        { status: 500 }
      );
    }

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

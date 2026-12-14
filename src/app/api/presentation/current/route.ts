import { NextResponse } from "next/server";
import {
  createServiceRoleClient,
  isServiceRoleConfigured,
} from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isServiceRoleConfigured()) {
    return NextResponse.json(
      {
        is_published: false,
        show_draw_number: true,
        recipient_name: null,
        sender_display: null,
        message_text: null,
        draw_number: null,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const supabase = createServiceRoleClient();
  const { data } = await supabase
    .from("presentation_state")
    .select(
      "id, active_message_id, draw_number, recipient_name, sender_display, message_text, is_published, show_draw_number, updated_at"
    )
    .eq("id", 1)
    .maybeSingle();

  if (!data || !data.is_published) {
    return NextResponse.json(
      {
        is_published: false,
        show_draw_number: data?.show_draw_number ?? true,
        recipient_name: null,
        sender_display: null,
        message_text: null,
        draw_number: null,
        updated_at: data?.updated_at ?? new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store" },
  });
}

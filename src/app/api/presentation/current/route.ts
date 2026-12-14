import { NextResponse } from "next/server";
import { dbOne, isDbConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

interface CurrentPresentationRow {
  id: number;
  active_message_id: string | null;
  draw_number: number | null;
  recipient_name: string | null;
  sender_display: string | null;
  message_text: string | null;
  is_published: boolean;
  show_draw_number: boolean;
  updated_at: string;
}

const STANDBY = {
  is_published: false,
  show_draw_number: true,
  recipient_name: null,
  sender_display: null,
  message_text: null,
  draw_number: null,
};

export async function GET() {
  if (!isDbConfigured()) {
    return NextResponse.json(STANDBY, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  const data = await dbOne<CurrentPresentationRow>(
    `SELECT id, active_message_id, draw_number, recipient_name, sender_display,
            message_text, is_published, show_draw_number, updated_at
     FROM public.presentation_state
     WHERE id = 1`
  ).catch(() => null);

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

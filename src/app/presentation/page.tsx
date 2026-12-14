import { getSiteSettings } from "@/lib/settings";
import { dbOne, isDbConfigured } from "@/lib/db";
import { VideotronStage } from "@/components/presentation/VideotronStage";

export const dynamic = "force-dynamic";

interface PresentationRow {
  is_published: boolean;
  show_draw_number: boolean;
  draw_number: number | null;
  recipient_name: string | null;
  sender_display: string | null;
  message_text: string | null;
  updated_at: string;
}

export default async function PresentationPage() {
  const settings = await getSiteSettings();

  let initialState: PresentationRow = {
    is_published: false,
    show_draw_number: settings.presentation_show_draw_number,
    draw_number: null,
    recipient_name: null,
    sender_display: null,
    message_text: null,
    updated_at: new Date().toISOString(),
  };

  if (isDbConfigured()) {
    const data = await dbOne<PresentationRow>(
      `SELECT is_published, show_draw_number, draw_number, recipient_name,
              sender_display, message_text, updated_at
       FROM public.presentation_state
       WHERE id = 1`
    ).catch(() => null);

    if (data && data.is_published) {
      initialState = data;
    }
  }

  return (
    <VideotronStage
      initialState={initialState}
      eventName={settings.event_name}
    />
  );
}

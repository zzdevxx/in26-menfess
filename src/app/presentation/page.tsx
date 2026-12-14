import { getSiteSettings } from "@/lib/settings";
import {
  createServiceRoleClient,
  isServiceRoleConfigured,
} from "@/lib/supabase/admin";
import { VideotronStage } from "@/components/presentation/VideotronStage";

export const dynamic = "force-dynamic";

export default async function PresentationPage() {
  const settings = await getSiteSettings();

  let initialState = {
    is_published: false,
    show_draw_number: settings.presentation_show_draw_number,
    draw_number: null as number | null,
    recipient_name: null as string | null,
    sender_display: null as string | null,
    message_text: null as string | null,
    updated_at: new Date().toISOString(),
  };

  if (isServiceRoleConfigured()) {
    const supabase = createServiceRoleClient();
    const { data } = await supabase
      .from("presentation_state")
      .select(
        "is_published, show_draw_number, draw_number, recipient_name, sender_display, message_text, updated_at"
      )
      .eq("id", 1)
      .maybeSingle();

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

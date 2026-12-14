import {
  DEFAULT_SITE_SETTINGS,
  type SiteSettings,
} from "@/types/database";
import {
  createServiceRoleClient,
  isServiceRoleConfigured,
} from "@/lib/supabase/admin";

export async function getSiteSettings(): Promise<SiteSettings> {
  if (!isServiceRoleConfigured()) {
    return DEFAULT_SITE_SETTINGS;
  }

  try {
    const supabase = createServiceRoleClient();
    const { data, error } = await supabase
      .from("app_settings")
      .select("setting_value, updated_at")
      .eq("setting_key", "site_config")
      .maybeSingle();

    if (error || !data?.setting_value) {
      return DEFAULT_SITE_SETTINGS;
    }

    const raw = data.setting_value as Partial<SiteSettings>;
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...raw,
      updated_at: data.updated_at || DEFAULT_SITE_SETTINGS.updated_at,
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export function getPublicSiteSettings(settings: SiteSettings) {
  return {
    event_name: settings.event_name,
    menfess_title: settings.menfess_title,
    menfess_subtitle: settings.menfess_subtitle,
    allow_anonymous: settings.allow_anonymous,
    anonymous_label: settings.anonymous_label,
    max_message_length: settings.max_message_length,
  };
}

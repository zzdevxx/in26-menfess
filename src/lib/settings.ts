import {
  DEFAULT_SITE_SETTINGS,
  type SiteSettings,
} from "@/types/database";
import { dbOne, isDbConfigured } from "@/lib/db";

interface AppSettingsRow {
  setting_value: Partial<SiteSettings>;
  updated_at: string;
}

export async function getSiteSettings(): Promise<SiteSettings> {
  if (!isDbConfigured()) {
    return DEFAULT_SITE_SETTINGS;
  }

  try {
    const data = await dbOne<AppSettingsRow>(
      `SELECT setting_value, updated_at
       FROM public.app_settings
       WHERE setting_key = 'site_config'`
    );

    if (!data?.setting_value) {
      return DEFAULT_SITE_SETTINGS;
    }

    const raw = data.setting_value as Partial<SiteSettings>;
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...raw,
      // The 2026 event runs without anonymous menfess: every message carries
      // the sender's name so nobody can hide behind an alias.
      allow_anonymous: false,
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

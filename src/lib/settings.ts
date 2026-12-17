import {
  DEFAULT_SITE_SETTINGS,
  type SiteSettings,
} from "@/types/database";
import { dbOne, isDbConfigured } from "@/lib/db";

interface AppSettingsRow {
  setting_value: Partial<SiteSettings>;
  updated_at: string;
}

const SETTINGS_TTL_MS = 60_000;
let settingsCache: { value: SiteSettings; expiresAt: number } | null = null;

export function clearSiteSettingsCache() {
  settingsCache = null;
}

export async function getSiteSettings(): Promise<SiteSettings> {
  if (!isDbConfigured()) {
    return DEFAULT_SITE_SETTINGS;
  }

  const now = Date.now();
  if (settingsCache && settingsCache.expiresAt > now) {
    return settingsCache.value;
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
    const value: SiteSettings = {
      ...DEFAULT_SITE_SETTINGS,
      ...raw,
      updated_at: data.updated_at || DEFAULT_SITE_SETTINGS.updated_at,
    };
    settingsCache = { value, expiresAt: now + SETTINGS_TTL_MS };
    return value;
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

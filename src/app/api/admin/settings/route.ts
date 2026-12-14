import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi, logAdminActivity } from "@/lib/auth";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { getSiteSettings } from "@/lib/settings";
import type { SiteSettings } from "@/types/database";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminApi("manage_settings");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
}

export async function PUT(req: NextRequest) {
  const auth = await requireAdminApi("manage_settings");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = (await req.json().catch(() => null)) as Partial<SiteSettings> | null;
  if (!body) {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  const current = await getSiteSettings();

  const maxLen = Math.min(
    1000,
    Math.max(50, Number(body.max_message_length ?? current.max_message_length))
  );

  const blockedWords = Array.isArray(body.custom_blocked_words)
    ? body.custom_blocked_words
        .map((w) => String(w).trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 200)
    : current.custom_blocked_words;

  const updatedValue: SiteSettings = {
    ...current,
    event_name: String(body.event_name || current.event_name).trim().slice(0, 80),
    site_url: String(body.site_url || current.site_url)
      .trim()
      .replace(/\/+$/, ""),
    anonymous_label:
      String(body.anonymous_label || current.anonymous_label)
        .trim()
        .slice(0, 40) || "Anonymous",
    allow_anonymous:
      typeof body.allow_anonymous === "boolean"
        ? body.allow_anonymous
        : current.allow_anonymous,
    max_message_length: maxLen,
    auto_moderation_enabled:
      typeof body.auto_moderation_enabled === "boolean"
        ? body.auto_moderation_enabled
        : current.auto_moderation_enabled,
    custom_blocked_words: blockedWords,
    export_prefix:
      String(body.export_prefix || current.export_prefix)
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, "") || "menfess-",
    presentation_show_draw_number:
      typeof body.presentation_show_draw_number === "boolean"
        ? body.presentation_show_draw_number
        : current.presentation_show_draw_number,
    updated_at: new Date().toISOString(),
  };

  const supabase = createServiceRoleClient();
  const { error } = await supabase
    .from("app_settings")
    .upsert(
      {
        setting_key: "site_config",
        setting_value: updatedValue,
      },
      { onConflict: "setting_key" }
    );

  if (error) {
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan ke database." },
      { status: 500 }
    );
  }

  await logAdminActivity({
    adminId: auth.admin.id,
    action: "SETTINGS_UPDATED",
    description: "Memperbarui konfigurasi website dan moderasi",
  });

  return NextResponse.json({ settings: updatedValue });
}

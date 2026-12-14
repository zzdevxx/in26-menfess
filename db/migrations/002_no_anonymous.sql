-- Natal UKK UNNES 2026 berjalan tanpa Menfess anonim: setiap pesan membawa
-- nama pengirim. Aplikasi sudah memaksa allow_anonymous=false saat membaca
-- pengaturan, migrasi ini menyelaraskan nilai tersimpan agar konsisten.
UPDATE public.app_settings
SET setting_value = jsonb_set(
      setting_value,
      '{allow_anonymous}',
      'false'::jsonb,
      true
    ),
    updated_at = now()
WHERE setting_key = 'site_config';

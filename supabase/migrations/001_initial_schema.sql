-- ============================================================================
-- MENFESS NATAL UKK UNNES 2026 - INITIAL DATABASE SCHEMA & SECURITY MIGRATION
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'moderator', 'operator')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_name TEXT NOT NULL CHECK (char_length(trim(sender_name)) >= 1 AND char_length(sender_name) <= 100),
  is_anonymous BOOLEAN NOT NULL DEFAULT false,
  recipient_name TEXT NOT NULL CHECK (char_length(trim(recipient_name)) >= 1 AND char_length(recipient_name) <= 100),
  message TEXT NOT NULL CHECK (char_length(trim(message)) >= 3 AND char_length(message) <= 1000),
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'FLAGGED', 'APPROVED', 'REJECTED', 'DRAWN', 'READ')),
  moderation_reason TEXT,
  moderation_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  drawn_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.draw_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES public.messages(id) ON DELETE RESTRICT,
  drawn_by UUID REFERENCES public.admin_users(id) ON DELETE SET NULL,
  draw_number INTEGER,
  drawn_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  confirmed_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES public.admin_users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_id UUID,
  description TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.app_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT UNIQUE NOT NULL,
  setting_value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.presentation_state (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  active_message_id UUID REFERENCES public.messages(id) ON DELETE SET NULL,
  draw_number INTEGER,
  recipient_name TEXT,
  sender_display TEXT,
  message_text TEXT,
  is_published BOOLEAN NOT NULL DEFAULT false,
  show_draw_number BOOLEAN NOT NULL DEFAULT true,
  updated_by UUID REFERENCES public.admin_users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.submission_rate_limits (
  ip_hash TEXT PRIMARY KEY,
  window_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  request_count INTEGER NOT NULL DEFAULT 1,
  last_message_hash TEXT,
  last_submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. INDEXES & CONSTRAINTS
-- ----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_messages_status_created ON public.messages (status, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON public.messages (created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_messages_deleted_at ON public.messages (deleted_at) WHERE deleted_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_draw_history_confirmed ON public.draw_history (draw_number DESC) WHERE confirmed_at IS NOT NULL AND cancelled_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_draw_history_active_lock ON public.draw_history (message_id) WHERE cancelled_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_draw_history_draw_number ON public.draw_history (draw_number) WHERE draw_number IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_draw_history_active_message ON public.draw_history (message_id) WHERE cancelled_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON public.activity_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_users_auth ON public.admin_users (auth_user_id);

-- ----------------------------------------------------------------------------
-- 3. TRIGGERS
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_messages_updated_at ON public.messages;
CREATE TRIGGER trg_messages_updated_at
  BEFORE UPDATE ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_app_settings_updated_at ON public.app_settings;
CREATE TRIGGER trg_app_settings_updated_at
  BEFORE UPDATE ON public.app_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_presentation_state_updated_at ON public.presentation_state;
CREATE TRIGGER trg_presentation_state_updated_at
  BEFORE UPDATE ON public.presentation_state
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. SEED DEFAULT SETTINGS & PRESENTATION STATE
-- ----------------------------------------------------------------------------

INSERT INTO public.app_settings (setting_key, setting_value)
VALUES (
  'site_config',
  '{
    "id": 1,
    "event_name": "NATAL UKK UNNES 2026",
    "menfess_title": "SHARE YOUR MESSAGE",
    "menfess_subtitle": "Mari berbagi pesan, kasih, dan sukacita dalam perayaan Natal UKK UNNES 2026.",
    "site_url": "https://menfess-natal-ukk-unnes-2026.vercel.app",
    "anonymous_label": "Anonymous",
    "allow_anonymous": true,
    "max_message_length": 400,
    "auto_moderation_enabled": true,
    "custom_blocked_words": [],
    "export_prefix": "menfess-",
    "export_counter": 0,
    "presentation_show_draw_number": true,
    "presentation_auto_refresh_sec": 5
  }'::jsonb
)
ON CONFLICT (setting_key) DO NOTHING;

INSERT INTO public.presentation_state (id, is_published, show_draw_number)
VALUES (1, false, true)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 5. HELPER & ATOMIC RPC FUNCTIONS
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.current_admin_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.admin_users
  WHERE auth_user_id = auth.uid() AND is_active = true
  LIMIT 1;
$$;

-- Rate limiting + duplicate spam protection
CREATE OR REPLACE FUNCTION public.check_and_increment_rate_limit(
  p_ip_hash TEXT,
  p_msg_hash TEXT,
  p_max_requests INTEGER DEFAULT 8,
  p_window_seconds INTEGER DEFAULT 300
)
RETURNS TABLE(allowed BOOLEAN, reason TEXT, retry_after_seconds INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.submission_rate_limits%ROWTYPE;
  v_elapsed INTEGER;
BEGIN
  SELECT * INTO v_row
  FROM public.submission_rate_limits
  WHERE ip_hash = p_ip_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.submission_rate_limits (ip_hash, window_start, request_count, last_message_hash, last_submitted_at)
    VALUES (p_ip_hash, NOW(), 1, p_msg_hash, NOW());
    RETURN QUERY SELECT true, NULL::TEXT, 0;
    RETURN;
  END IF;

  -- Block identical consecutive message within 2 minutes
  IF v_row.last_message_hash = p_msg_hash
     AND EXTRACT(EPOCH FROM (NOW() - v_row.last_submitted_at)) < 120 THEN
    RETURN QUERY SELECT false, 'Pesan serupa baru saja dikirim. Mohon tunggu sebentar.', 120 - FLOOR(EXTRACT(EPOCH FROM (NOW() - v_row.last_submitted_at)))::INTEGER;
    RETURN;
  END IF;

  v_elapsed := FLOOR(EXTRACT(EPOCH FROM (NOW() - v_row.window_start)))::INTEGER;

  IF v_elapsed >= p_window_seconds THEN
    UPDATE public.submission_rate_limits
    SET window_start = NOW(),
        request_count = 1,
        last_message_hash = p_msg_hash,
        last_submitted_at = NOW()
    WHERE ip_hash = p_ip_hash;
    RETURN QUERY SELECT true, NULL::TEXT, 0;
    RETURN;
  END IF;

  IF v_row.request_count >= p_max_requests THEN
    RETURN QUERY SELECT false, 'Terlalu banyak kiriman dalam waktu singkat. Silakan coba lagi beberapa menit lagi.', GREATEST(1, p_window_seconds - v_elapsed);
    RETURN;
  END IF;

  UPDATE public.submission_rate_limits
  SET request_count = v_row.request_count + 1,
      last_message_hash = p_msg_hash,
      last_submitted_at = NOW()
  WHERE ip_hash = p_ip_hash;

  RETURN QUERY SELECT true, NULL::TEXT, 0;
END;
$$;

-- Atomic Step 1 of Random Draw: Reserve a single APPROVED message without confirming yet
CREATE OR REPLACE FUNCTION public.reserve_random_draw(p_admin_id UUID)
RETURNS TABLE(
  draw_id UUID,
  message_id UUID,
  sender_name TEXT,
  is_anonymous BOOLEAN,
  recipient_name TEXT,
  message TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin public.admin_users%ROWTYPE;
  v_existing RECORD;
  v_picked public.messages%ROWTYPE;
  v_draw_id UUID;
BEGIN
  SELECT * INTO v_admin FROM public.admin_users WHERE id = p_admin_id AND is_active = true;
  IF NOT FOUND OR v_admin.role NOT IN ('super_admin', 'operator') THEN
    RAISE EXCEPTION 'Unauthorized: hanya Operator atau Super Admin yang dapat melakukan Random Draw';
  END IF;

  -- Clean up expired unconfirmed reservations
  UPDATE public.draw_history
  SET cancelled_at = NOW(), expires_at = NULL
  WHERE confirmed_at IS NULL AND cancelled_at IS NULL AND expires_at < NOW();

  -- If this operator already holds an active unconfirmed reservation, return it
  SELECT dh.id AS dh_id, m.*
  INTO v_existing
  FROM public.draw_history dh
  JOIN public.messages m ON m.id = dh.message_id
  WHERE dh.drawn_by = p_admin_id
    AND dh.confirmed_at IS NULL
    AND dh.cancelled_at IS NULL
    AND m.deleted_at IS NULL
    AND m.status = 'APPROVED'
  ORDER BY dh.drawn_at DESC
  LIMIT 1;

  IF FOUND THEN
    RETURN QUERY SELECT v_existing.dh_id, v_existing.id, v_existing.sender_name, v_existing.is_anonymous, v_existing.recipient_name, v_existing.message, v_existing.created_at;
    RETURN;
  END IF;

  -- Lock one random eligible APPROVED message atomically
  SELECT m.* INTO v_picked
  FROM public.messages m
  WHERE m.status = 'APPROVED'
    AND m.deleted_at IS NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.draw_history dh
      WHERE dh.message_id = m.id
        AND dh.cancelled_at IS NULL
    )
  ORDER BY random()
  LIMIT 1
  FOR UPDATE OF m SKIP LOCKED;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tidak ada pesan APPROVED yang tersedia untuk diundi';
  END IF;

  INSERT INTO public.draw_history (message_id, drawn_by, drawn_at, expires_at)
  VALUES (v_picked.id, p_admin_id, NOW(), NOW() + INTERVAL '15 minutes')
  RETURNING id INTO v_draw_id;

  INSERT INTO public.activity_logs (admin_id, action, target_id, description, metadata)
  VALUES (
    p_admin_id,
    'DRAW_RESERVED',
    v_picked.id,
    'Mengundi kandidat pesan untuk ditinjau operator',
    jsonb_build_object('draw_id', v_draw_id, 'recipient', v_picked.recipient_name)
  );

  RETURN QUERY SELECT v_draw_id, v_picked.id, v_picked.sender_name, v_picked.is_anonymous, v_picked.recipient_name, v_picked.message, v_picked.created_at;
END;
$$;

-- Atomic Step 2a: Confirm Draw -> marks message DRAWN & assigns sequential draw_number
CREATE OR REPLACE FUNCTION public.confirm_random_draw(p_draw_id UUID, p_admin_id UUID)
RETURNS TABLE(
  draw_id UUID,
  draw_number INTEGER,
  message_id UUID,
  drawn_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin public.admin_users%ROWTYPE;
  v_dh public.draw_history%ROWTYPE;
  v_msg public.messages%ROWTYPE;
  v_next_num INTEGER;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  SELECT * INTO v_admin FROM public.admin_users WHERE id = p_admin_id AND is_active = true;
  IF NOT FOUND OR v_admin.role NOT IN ('super_admin', 'operator') THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  -- Serialize sequential draw_number generation
  PERFORM pg_advisory_xact_lock(20261225);

  SELECT * INTO v_dh
  FROM public.draw_history
  WHERE id = p_draw_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Data reservasi Draw tidak ditemukan';
  END IF;

  IF v_dh.cancelled_at IS NOT NULL THEN
    RAISE EXCEPTION 'Pilihan Draw ini sudah dibatalkan';
  END IF;

  IF v_dh.confirmed_at IS NOT NULL THEN
    RETURN QUERY SELECT v_dh.id, v_dh.draw_number, v_dh.message_id, v_dh.drawn_at;
    RETURN;
  END IF;

  IF v_dh.drawn_by IS DISTINCT FROM p_admin_id AND v_admin.role <> 'super_admin' THEN
    RAISE EXCEPTION 'Reservasi Draw ini sedang dipegang operator lain';
  END IF;

  SELECT * INTO v_msg
  FROM public.messages
  WHERE id = v_dh.message_id AND deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND OR v_msg.status <> 'APPROVED' THEN
    RAISE EXCEPTION 'Pesan tidak lagi berstatus APPROVED';
  END IF;

  SELECT COALESCE(MAX(dh.draw_number), 0) + 1
  INTO v_next_num
  FROM public.draw_history dh
  WHERE dh.draw_number IS NOT NULL;

  UPDATE public.draw_history
  SET draw_number = v_next_num,
      confirmed_at = v_now,
      drawn_at = v_now,
      expires_at = NULL
  WHERE id = p_draw_id;

  UPDATE public.messages
  SET status = 'DRAWN',
      drawn_at = v_now
  WHERE id = v_msg.id;

  INSERT INTO public.activity_logs (admin_id, action, target_id, description, metadata)
  VALUES (
    p_admin_id,
    'DRAW_CONFIRMED',
    v_msg.id,
    format('Mengonfirmasi Draw #%s untuk %s', lpad(v_next_num::text, 3, '0'), v_msg.recipient_name),
    jsonb_build_object('draw_id', p_draw_id, 'draw_number', v_next_num)
  );

  RETURN QUERY SELECT p_draw_id, v_next_num, v_msg.id, v_now;
END;
$$;

-- Atomic Step 2b: Cancel Selection -> keeps message APPROVED & releases reservation
CREATE OR REPLACE FUNCTION public.cancel_random_draw(p_draw_id UUID, p_admin_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin public.admin_users%ROWTYPE;
  v_dh public.draw_history%ROWTYPE;
BEGIN
  SELECT * INTO v_admin FROM public.admin_users WHERE id = p_admin_id AND is_active = true;
  IF NOT FOUND OR v_admin.role NOT IN ('super_admin', 'operator') THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO v_dh FROM public.draw_history WHERE id = p_draw_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF v_dh.confirmed_at IS NOT NULL THEN
    RAISE EXCEPTION 'Draw yang sudah dikonfirmasi tidak dapat dibatalkan melalui Cancel Selection';
  END IF;

  IF v_dh.cancelled_at IS NOT NULL THEN
    RETURN true;
  END IF;

  IF v_dh.drawn_by IS DISTINCT FROM p_admin_id AND v_admin.role <> 'super_admin' THEN
    RAISE EXCEPTION 'Reservasi Draw ini milik operator lain';
  END IF;

  UPDATE public.draw_history
  SET cancelled_at = NOW(), expires_at = NULL
  WHERE id = p_draw_id;

  INSERT INTO public.activity_logs (admin_id, action, target_id, description, metadata)
  VALUES (
    p_admin_id,
    'DRAW_CANCELLED',
    v_dh.message_id,
    'Membatalkan pilihan Draw; pesan tetap berstatus APPROVED',
    jsonb_build_object('draw_id', p_draw_id)
  );

  RETURN true;
END;
$$;

-- Mark Drawn Message as Read
CREATE OR REPLACE FUNCTION public.mark_draw_as_read(p_message_id UUID, p_admin_id UUID)
RETURNS TIMESTAMPTZ
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin public.admin_users%ROWTYPE;
  v_now TIMESTAMPTZ := NOW();
  v_msg public.messages%ROWTYPE;
BEGIN
  SELECT * INTO v_admin FROM public.admin_users WHERE id = p_admin_id AND is_active = true;
  IF NOT FOUND OR v_admin.role NOT IN ('super_admin', 'operator') THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO v_msg FROM public.messages WHERE id = p_message_id AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pesan tidak ditemukan';
  END IF;

  IF v_msg.status NOT IN ('DRAWN', 'READ') THEN
    RAISE EXCEPTION 'Hanya pesan berstatus DRAWN yang dapat ditandai sebagai READ';
  END IF;

  UPDATE public.messages
  SET status = 'READ',
      read_at = COALESCE(read_at, v_now)
  WHERE id = p_message_id;

  UPDATE public.draw_history
  SET read_at = COALESCE(read_at, v_now)
  WHERE message_id = p_message_id
    AND confirmed_at IS NOT NULL
    AND cancelled_at IS NULL;

  INSERT INTO public.activity_logs (admin_id, action, target_id, description)
  VALUES (
    p_admin_id,
    'DRAW_MARKED_READ',
    p_message_id,
    format('Menandai pesan untuk %s telah dibacakan MC', v_msg.recipient_name)
  );

  RETURN v_now;
END;
$$;

-- ----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.draw_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.presentation_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_rate_limits ENABLE ROW LEVEL SECURITY;

-- admin_users policies
DROP POLICY IF EXISTS "Admins can view own profile" ON public.admin_users;
CREATE POLICY "Admins can view own profile"
  ON public.admin_users FOR SELECT
  TO authenticated
  USING (auth_user_id = auth.uid() OR public.current_admin_role() = 'super_admin');

DROP POLICY IF EXISTS "Super admin manages admin_users" ON public.admin_users;
CREATE POLICY "Super admin manages admin_users"
  ON public.admin_users FOR ALL
  TO authenticated
  USING (public.current_admin_role() = 'super_admin')
  WITH CHECK (public.current_admin_role() = 'super_admin');

-- messages policies (NO public/anon access!)
DROP POLICY IF EXISTS "Active admins can read messages" ON public.messages;
CREATE POLICY "Active admins can read messages"
  ON public.messages FOR SELECT
  TO authenticated
  USING (public.current_admin_role() IN ('super_admin', 'moderator', 'operator'));

DROP POLICY IF EXISTS "Moderators and super admin can update messages" ON public.messages;
CREATE POLICY "Moderators and super admin can update messages"
  ON public.messages FOR UPDATE
  TO authenticated
  USING (public.current_admin_role() IN ('super_admin', 'moderator'))
  WITH CHECK (public.current_admin_role() IN ('super_admin', 'moderator'));

DROP POLICY IF EXISTS "Super admin can delete messages" ON public.messages;
CREATE POLICY "Super admin can delete messages"
  ON public.messages FOR DELETE
  TO authenticated
  USING (public.current_admin_role() = 'super_admin');

-- draw_history policies
DROP POLICY IF EXISTS "Active admins can read draw_history" ON public.draw_history;
CREATE POLICY "Active admins can read draw_history"
  ON public.draw_history FOR SELECT
  TO authenticated
  USING (public.current_admin_role() IN ('super_admin', 'moderator', 'operator'));

-- activity_logs policies
DROP POLICY IF EXISTS "Active admins can read activity_logs" ON public.activity_logs;
CREATE POLICY "Active admins can read activity_logs"
  ON public.activity_logs FOR SELECT
  TO authenticated
  USING (public.current_admin_role() IN ('super_admin', 'moderator', 'operator'));

-- app_settings policies
DROP POLICY IF EXISTS "Active admins can read app_settings" ON public.app_settings;
CREATE POLICY "Active admins can read app_settings"
  ON public.app_settings FOR SELECT
  TO authenticated
  USING (public.current_admin_role() IN ('super_admin', 'moderator', 'operator'));

DROP POLICY IF EXISTS "Super admin can update app_settings" ON public.app_settings;
CREATE POLICY "Super admin can update app_settings"
  ON public.app_settings FOR ALL
  TO authenticated
  USING (public.current_admin_role() = 'super_admin')
  WITH CHECK (public.current_admin_role() = 'super_admin');

-- presentation_state policies:
-- Videotron only reads the single published message (already anonymized if is_anonymous)
DROP POLICY IF EXISTS "Public can view published presentation state" ON public.presentation_state;
CREATE POLICY "Public can view published presentation state"
  ON public.presentation_state FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.current_admin_role() IN ('super_admin', 'operator'));

DROP POLICY IF EXISTS "Operators and super admin update presentation state" ON public.presentation_state;
CREATE POLICY "Operators and super admin update presentation state"
  ON public.presentation_state FOR UPDATE
  TO authenticated
  USING (public.current_admin_role() IN ('super_admin', 'operator'))
  WITH CHECK (public.current_admin_role() IN ('super_admin', 'operator'));

-- Enable Supabase Realtime for presentation_state and messages
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.presentation_state;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;

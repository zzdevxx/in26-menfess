-- ============================================================================
-- 003 - PUBLIC WALL, REPLIES, "PILIHAN TAYANG", AND AUTO-APPROVAL
-- Pesan yang lolos filter langsung tayang; hanya FLAGGED yang menunggu review.
-- ============================================================================

-- 1. Status cleanup: PENDING tidak lagi diproduksi.
UPDATE public.messages SET status = 'APPROVED' WHERE status = 'PENDING';

ALTER TABLE public.messages ALTER COLUMN status SET DEFAULT 'APPROVED';

ALTER TABLE public.messages DROP CONSTRAINT IF EXISTS messages_status_check;
ALTER TABLE public.messages ADD CONSTRAINT messages_status_check
  CHECK (status IN ('APPROVED', 'FLAGGED', 'REJECTED', 'DRAWN', 'READ'));

-- 2. "Pilihan Tayang": ditandai tim acara, diexport tim multimedia.
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS curated_at TIMESTAMPTZ;
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS curated_by UUID
  REFERENCES public.admin_users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_messages_curated
  ON public.messages (curated_at DESC)
  WHERE curated_at IS NOT NULL AND deleted_at IS NULL;

-- 3. Laporan ringan dari dinding publik.
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS report_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS last_reported_at TIMESTAMPTZ;

-- 4. Reply sebagai entitas terpisah agar query pesan utama tidak berubah.
CREATE TABLE IF NOT EXISTS public.message_replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  sender_name TEXT NOT NULL
    CHECK (char_length(trim(sender_name)) >= 1 AND char_length(sender_name) <= 100),
  message TEXT NOT NULL
    CHECK (char_length(trim(message)) >= 1 AND char_length(message) <= 300),
  status TEXT NOT NULL DEFAULT 'APPROVED'
    CHECK (status IN ('APPROVED', 'FLAGGED', 'REJECTED')),
  moderation_reason TEXT,
  moderation_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  report_count INTEGER NOT NULL DEFAULT 0,
  last_reported_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_replies_message_created
  ON public.message_replies (message_id, created_at)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_replies_status_created
  ON public.message_replies (status, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_replies_deleted_at
  ON public.message_replies (deleted_at)
  WHERE deleted_at IS NOT NULL;

-- 5. Panduan singkat state machine untuk operator.
COMMENT ON COLUMN public.messages.status IS
  'APPROVED = tayang, FLAGGED = disembunyikan sampai ditinjau, REJECTED = disembunyikan permanen, DRAWN/READ = warisan undian.';
COMMENT ON COLUMN public.messages.curated_at IS
  'Diisi saat tim acara menandai pesan sebagai Pilihan Tayang untuk videotron.';

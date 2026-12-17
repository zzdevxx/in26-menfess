-- Idempotency for client retries: resending the same request must not create
-- a second message.
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS client_request_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_messages_client_request_id
  ON public.messages (client_request_id)
  WHERE client_request_id IS NOT NULL;

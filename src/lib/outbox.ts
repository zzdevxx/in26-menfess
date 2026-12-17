/**
 * Client-side outbox for Menfess sends. A message is persisted before the
 * request leaves the browser, so a timeout, 5xx, or lost response can be
 * retried without losing the text or creating a duplicate (the server dedupes
 * on `clientRequestId`).
 */

export interface OutboxPayload {
  senderName: string;
  recipientName: string;
  message: string;
  clientRequestId: string;
}

export interface OutboxEntry {
  id: string;
  payload: OutboxPayload;
  createdAt: number;
  attempts: number;
  nextAttemptAt: number;
}

const STORAGE_KEY = "in26_menfess_outbox_v1";
const MAX_AGE_MS = 24 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 12;
const BASE_BACKOFF_MS = 5000;
const MAX_BACKOFF_MS = 60000;

export function backoffMs(attempts: number): number {
  const step = Math.max(0, attempts - 1);
  return Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * 2 ** step);
}

export function newRequestId(): string {
  try {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
    }
  } catch {
    // fall through to the timestamp fallback
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function read(): OutboxEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as OutboxEntry[]) : [];
  } catch {
    return [];
  }
}

function write(entries: OutboxEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Storage full or blocked: the in-memory retry still runs this session.
  }
}

export function listOutbox(): OutboxEntry[] {
  const now = Date.now();
  return read().filter(
    (entry) =>
      now - entry.createdAt < MAX_AGE_MS && entry.attempts < MAX_ATTEMPTS
  );
}

export function enqueueOutbox(payload: OutboxPayload): OutboxEntry {
  const entry: OutboxEntry = {
    id: payload.clientRequestId,
    payload,
    createdAt: Date.now(),
    attempts: 0,
    nextAttemptAt: Date.now(),
  };
  write([...read().filter((e) => e.id !== entry.id), entry]);
  return entry;
}

export function removeOutbox(id: string): void {
  write(read().filter((entry) => entry.id !== id));
}

export function markOutboxAttempt(id: string): OutboxEntry | null {
  const entries = read();
  const entry = entries.find((e) => e.id === id);
  if (!entry) return null;
  entry.attempts += 1;
  entry.nextAttemptAt = Date.now() + backoffMs(entry.attempts);
  write(entries);
  return entry;
}

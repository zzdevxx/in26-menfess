import type { MessageRecord } from "@/types/database";

/**
 * Merge a server-authoritative message into the visible admin list.
 *
 * - A matching row keeps its position and is replaced by the new record.
 * - A row that no longer passes the active filter is removed.
 * - Unknown ids are left alone: admin pages do not create messages, and
 *   inserting would break the server-driven pagination order.
 */
export function applyMessageUpdate(
  list: MessageRecord[],
  updated: MessageRecord,
  keep?: (message: MessageRecord) => boolean
): MessageRecord[] {
  const index = list.findIndex((message) => message.id === updated.id);
  if (index === -1) return list;

  if (keep && !keep(updated)) {
    return list.filter((message) => message.id !== updated.id);
  }

  const next = list.slice();
  next[index] = updated;
  return next;
}

/** Version check for optimistic concurrency on `updated_at` timestamps. */
export function isSameVersion(
  a: string | null | undefined,
  b: string | null | undefined
): boolean {
  if (!a || !b) return false;
  const left = new Date(a).getTime();
  const right = new Date(b).getTime();
  return Number.isFinite(left) && Number.isFinite(right) && left === right;
}

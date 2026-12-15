import { dbQuery, isDbConfigured } from "@/lib/db";
import type { PublicMessage, PublicReply } from "@/types/database";

export const WALL_PAGE_SIZE = 20;
export const WALL_REPLY_PREVIEW = 3;

interface WallRow {
  id: string;
  sender_name: string;
  recipient_name: string;
  message: string;
  created_at: string;
  reply_count: number;
  replies: PublicReply[] | null;
}

export interface WallPage {
  messages: PublicMessage[];
  nextCursor: string | null;
}

export interface ThreadPage {
  message: PublicMessage;
  replies: PublicReply[];
  nextCursor: string | null;
  replyCount: number;
}

/** Cursor is opaque enough for a URL: "<created_at>|<uuid>". */
export function encodeCursor(createdAt: string, id: string): string {
  return `${createdAt}|${id}`;
}

export function decodeCursor(
  raw: string | null | undefined
): { createdAt: string; id: string } | null {
  if (!raw) return null;
  const separator = raw.lastIndexOf("|");
  if (separator <= 0) return null;
  const createdAt = raw.slice(0, separator);
  const id = raw.slice(separator + 1);
  if (!createdAt || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  if (Number.isNaN(Date.parse(createdAt))) return null;
  return { createdAt, id };
}

export async function getWallPage(
  cursor: string | null,
  limit: number = WALL_PAGE_SIZE
): Promise<WallPage> {
  if (!isDbConfigured()) return { messages: [], nextCursor: null };

  const decoded = decodeCursor(cursor);
  const rows = await dbQuery<WallRow>(
    `SELECT m.id, m.sender_name, m.recipient_name, m.message, m.created_at,
            COALESCE(t.reply_count, 0)::int AS reply_count,
            COALESCE(t.replies, '[]'::json) AS replies
       FROM public.messages m
       LEFT JOIN LATERAL (
         SELECT
           (SELECT count(*)::int
              FROM public.message_replies rp
             WHERE rp.message_id = m.id
               AND rp.status = 'APPROVED'
               AND rp.deleted_at IS NULL) AS reply_count,
           (SELECT COALESCE(json_agg(x ORDER BY x.created_at), '[]'::json)
              FROM (
                SELECT rp.id, rp.sender_name, rp.message, rp.created_at
                  FROM public.message_replies rp
                 WHERE rp.message_id = m.id
                   AND rp.status = 'APPROVED'
                   AND rp.deleted_at IS NULL
                 ORDER BY rp.created_at ASC
                 LIMIT ${WALL_REPLY_PREVIEW}
              ) x) AS replies
       ) t ON true
      WHERE m.status = 'APPROVED'
        AND m.deleted_at IS NULL
        AND ($1::timestamptz IS NULL OR (m.created_at, m.id) < ($1::timestamptz, $2::uuid))
      ORDER BY m.created_at DESC, m.id DESC
      LIMIT $3`,
    [decoded?.createdAt ?? null, decoded?.id ?? null, limit]
  );

  const messages = rows.map((row) => ({
    ...row,
    replies: row.replies ?? [],
  }));
  const last = messages[messages.length - 1];
  const nextCursor =
    messages.length === limit && last
      ? encodeCursor(last.created_at, last.id)
      : null;

  return { messages, nextCursor };
}

export async function getLatestMessages(limit = 3): Promise<PublicMessage[]> {
  const { messages } = await getWallPage(null, limit);
  return messages;
}

interface ThreadMainRow {
  id: string;
  sender_name: string;
  recipient_name: string;
  message: string;
  created_at: string;
}

export async function getThreadPage(
  id: string,
  cursor: string | null
): Promise<ThreadPage | null> {
  if (!isDbConfigured()) return null;

  const decoded = decodeCursor(cursor);

  const mainRows = await dbQuery<ThreadMainRow>(
    `SELECT id, sender_name, recipient_name, message, created_at
       FROM public.messages
      WHERE id = $1 AND status = 'APPROVED' AND deleted_at IS NULL`,
    [id]
  );
  const main = mainRows[0];
  if (!main) return null;

  const [replies, countRows] = await Promise.all([
    dbQuery<PublicReply>(
      `SELECT id, sender_name, message, created_at
         FROM public.message_replies
        WHERE message_id = $1
          AND status = 'APPROVED'
          AND deleted_at IS NULL
          AND ($2::timestamptz IS NULL OR (created_at, id) > ($2::timestamptz, $3::uuid))
        ORDER BY created_at ASC, id ASC
        LIMIT ${WALL_PAGE_SIZE}`,
      [id, decoded?.createdAt ?? null, decoded?.id ?? null]
    ),
    dbQuery<{ count: number }>(
      `SELECT count(*)::int AS count
         FROM public.message_replies
        WHERE message_id = $1 AND status = 'APPROVED' AND deleted_at IS NULL`,
      [id]
    ),
  ]);

  const last = replies[replies.length - 1];
  const nextCursor =
    replies.length === WALL_PAGE_SIZE && last
      ? encodeCursor(last.created_at, last.id)
      : null;

  return {
    message: { ...main, reply_count: countRows[0]?.count ?? 0, replies: [] },
    replies,
    nextCursor,
    replyCount: countRows[0]?.count ?? 0,
  };
}

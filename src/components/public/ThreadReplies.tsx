"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { ReportButton } from "@/components/public/ReportButton";
import type { PublicReply } from "@/types/database";

export function ThreadReplies({
  messageId,
  initialReplies,
  initialCursor,
  total,
}: {
  messageId: string;
  initialReplies: PublicReply[];
  initialCursor: string | null;
  total: number;
}) {
  const [replies, setReplies] = useState<PublicReply[]>(initialReplies);
  const [cursor, setCursor] = useState<string | null>(initialCursor);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const remaining = Math.max(0, total - replies.length);

  async function loadMore() {
    if (!cursor || loading) return;
    setLoading(true);
    setFailed(false);
    try {
      const res = await apiFetch(
        `/api/messages/${messageId}?cursor=${encodeURIComponent(cursor)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setFailed(true);
        return;
      }
      setReplies((prev) => [...prev, ...(data.replies ?? [])]);
      setCursor(data.nextCursor ?? null);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  if (replies.length === 0) {
    return (
      <p className="mt-5 border-t border-[#161d39]/15 pt-4 text-xs text-[#161d39]/60">
        Belum ada reply. Jadilah yang pertama membalas.
      </p>
    );
  }

  return (
    <div className="mt-5 border-t border-[#161d39]/15 pt-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#161d39]/60">
        {total} reply
      </p>

      <ul className="mt-3 space-y-4">
        {replies.map((reply) => (
          <li
            key={reply.id}
            className="border-l-2 border-[#161d39]/15 pl-3"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-[#161d39]">
                {reply.sender_name}
              </span>
              <span className="text-[10px] text-[#161d39]/55">
                {formatDateTime(reply.created_at)}
              </span>
            </div>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[#161d39]/85">
              {reply.message}
            </p>
            <div className="mt-1">
              <ReportButton messageId={messageId} replyId={reply.id} />
            </div>
          </li>
        ))}
      </ul>

      {failed && (
        <p className="mt-3 text-xs text-[#9b2c2c]">
          Gagal memuat reply. Coba lagi.
        </p>
      )}

      {cursor && (
        <button
          type="button"
          onClick={loadMore}
          disabled={loading}
          className="ink-btn-outline mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 px-4 py-2 text-xs font-semibold disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : null}
          <span>
            Muat 20 reply berikutnya{remaining > 0 ? ` (sisa ${remaining})` : ""}
          </span>
        </button>
      )}
    </div>
  );
}

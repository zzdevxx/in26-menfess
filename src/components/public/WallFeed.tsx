"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, MessageSquare } from "lucide-react";
import { ReportButton } from "@/components/public/ReportButton";
import { apiFetch } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { PublicMessage } from "@/types/database";

interface WallFeedProps {
  initial: {
    messages: PublicMessage[];
    nextCursor: string | null;
  };
}

/**
 * Wall list with client-side pagination. The first page is server-rendered and
 * cached as ISR; older pages are fetched on demand so the wall route stays
 * cacheable instead of going dynamic for the cursor query string.
 */
export function WallFeed({ initial }: WallFeedProps) {
  const [messages, setMessages] = useState(initial.messages);
  const [nextCursor, setNextCursor] = useState(initial.nextCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadMore() {
    if (!nextCursor || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch(
        `/api/messages?cursor=${encodeURIComponent(nextCursor)}`
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal memuat pesan berikutnya.");
        return;
      }
      const incoming: PublicMessage[] = data.messages ?? [];
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        return [...prev, ...incoming.filter((m) => !seen.has(m.id))];
      });
      setNextCursor(data.nextCursor ?? null);
    } catch {
      setError("Koneksi bermasalah. Coba lagi sebentar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <ul className="space-y-4">
        {messages.map((item) => (
          <li key={item.id}>
            <article className="public-card px-5 py-5 sm:px-6">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-xs font-semibold text-[#141414]">
                  {item.sender_name} &rarr; {item.recipient_name}
                </p>
                <span className="shrink-0 text-[10px] text-[#141414]/55">
                  {formatDateTime(item.created_at)}
                </span>
              </div>

              <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-[#141414]/90">
                {item.message}
              </p>

              {item.replies.length > 0 && (
                <ul className="mt-4 space-y-2.5 border-l-2 border-[#141414]/15 pl-3">
                  {item.replies.map((reply) => (
                    <li key={reply.id}>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#141414]">
                          {reply.sender_name}
                        </span>
                        <span className="text-[10px] text-[#141414]/50">
                          {formatDateTime(reply.created_at)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#141414]/80">
                        {reply.message}
                      </p>
                      <ReportButton messageId={item.id} replyId={reply.id} />
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={`/wall/${item.id}`}
                  className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[#141414] underline-offset-4 hover:underline"
                >
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.reply_count > 3
                    ? `Lihat seluruh ${item.reply_count} reply`
                    : item.reply_count > 0
                    ? `Balas (${item.reply_count} reply)`
                    : "Balas pesan ini"}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <ReportButton messageId={item.id} />
              </div>
            </article>
          </li>
        ))}
      </ul>

      {error && (
        <p className="mt-4 text-center text-xs text-[#141414]/75">{error}</p>
      )}

      {nextCursor && (
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => void loadMore()}
            disabled={loading}
            className="ink-btn-outline inline-flex min-h-12 items-center justify-center gap-2 px-6 py-3 text-sm font-semibold disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            {loading ? "Memuat..." : "Pesan berikutnya"}
          </button>
        </div>
      )}
    </>
  );
}

import Link from "next/link";
import { ArrowRight, MessageSquare } from "lucide-react";
import { StarryBackground } from "@/components/starry/StarryBackground";
import { PublicFooter, PublicHeader } from "@/components/public/PublicChrome";
import { ReportButton } from "@/components/public/ReportButton";
import { StickySendBar } from "@/components/public/StickySendBar";
import { getWallPage } from "@/lib/public-messages";
import { getSiteSettings } from "@/lib/settings";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function WallPage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  const [settings, params] = await Promise.all([getSiteSettings(), searchParams]);
  const { messages, nextCursor } = await getWallPage(params.cursor ?? null);

  return (
    <StarryBackground variant="tail">
      <PublicHeader eventName={settings.event_name} />

      <main className="relative flex-1 overflow-hidden px-4 py-8 pb-28 sm:px-6 sm:py-10 sm:pb-28">
        <div className="relative mx-auto w-full max-w-xl">
          <div className="mb-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/75">
              Menfess Natal 2026
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
              Dinding pesan
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-white/85">
              Seluruh pesan yang sudah tayang. Buka thread untuk membaca semua
              reply atau ikut membalas.
            </p>
          </div>

          {messages.length === 0 ? (
            <div className="public-card px-5 py-8 text-center sm:px-8">
              <p className="font-display text-lg font-bold text-[#141414]">
                Belum ada pesan yang tayang
              </p>
              <p className="mt-2 text-sm text-[#141414]/75">
                Jadilah yang pertama mengirim pesan Natal.
              </p>
              <Link
                href="/"
                className="ink-btn mt-5 inline-flex min-h-12 items-center justify-center px-5 py-3 text-sm font-semibold"
              >
                Kirim pesan
              </Link>
            </div>
          ) : (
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
                            <ReportButton
                              messageId={item.id}
                              replyId={reply.id}
                            />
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
          )}

          {nextCursor && (
            <div className="mt-5 text-center">
              <Link
                href={`/wall?cursor=${encodeURIComponent(nextCursor)}`}
                className="ink-btn-outline inline-flex min-h-12 items-center justify-center px-6 py-3 text-sm font-semibold"
              >
                Pesan berikutnya
              </Link>
            </div>
          )}
        </div>
      </main>

      <PublicFooter />
      <StickySendBar />
    </StarryBackground>
  );
}

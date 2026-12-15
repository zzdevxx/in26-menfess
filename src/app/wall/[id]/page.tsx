import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { StarryBackground } from "@/components/starry/StarryBackground";
import { PublicFooter, PublicHeader } from "@/components/public/PublicChrome";
import { ReportButton } from "@/components/public/ReportButton";
import { ReplyForm } from "@/components/public/ReplyForm";
import { ThreadReplies } from "@/components/public/ThreadReplies";
import { getThreadPage } from "@/lib/public-messages";
import { getSiteSettings } from "@/lib/settings";
import { formatDateTime } from "@/lib/format";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function ThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [settings, thread] = await Promise.all([
    getSiteSettings(),
    getThreadPage(id, null),
  ]);
  if (!thread) notFound();

  return (
    <StarryBackground>
      <PublicHeader eventName={settings.event_name} />

      <main className="relative flex-1 overflow-hidden px-4 py-8 sm:px-6 sm:py-10">
        <div className="relative mx-auto w-full max-w-xl">
          <Link
            href="/wall"
            className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[#d8cf74] hover:text-[#f6f1ad]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Kembali ke dinding
          </Link>

          <article className="public-card mt-3 px-5 py-5 sm:px-7 sm:py-6">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-semibold text-[#161d39]">
                {thread.message.sender_name} &rarr; {thread.message.recipient_name}
              </p>
              <span className="shrink-0 text-[10px] text-[#161d39]/55">
                {formatDateTime(thread.message.created_at)}
              </span>
            </div>

            <p className="mt-3 whitespace-pre-wrap text-base leading-relaxed text-[#161d39]/90">
              {thread.message.message}
            </p>

            <div className="mt-2">
              <ReportButton messageId={thread.message.id} />
            </div>

            <ReplyForm messageId={thread.message.id} />

            <ThreadReplies
              messageId={thread.message.id}
              initialReplies={thread.replies}
              initialCursor={thread.nextCursor}
              total={thread.replyCount}
            />
          </article>
        </div>
      </main>

      <PublicFooter />
    </StarryBackground>
  );
}

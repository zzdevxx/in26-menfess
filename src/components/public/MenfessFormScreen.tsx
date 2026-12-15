import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { StarryBackground } from "@/components/starry/StarryBackground";
import { PublicFooter, PublicHeader } from "@/components/public/PublicChrome";
import { SendMenfessForm } from "@/components/public/SendMenfessForm";
import { getSiteSettings } from "@/lib/settings";
import { getLatestMessages } from "@/lib/public-messages";

export async function MenfessFormScreen() {
  const [settings, latest] = await Promise.all([
    getSiteSettings(),
    getLatestMessages(3),
  ]);

  return (
    <StarryBackground>
      <PublicHeader eventName={settings.event_name} />

      <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-6 sm:px-6 sm:py-10">
        <div className="relative mx-auto w-full max-w-xl animate-reveal">
          <span aria-hidden="true" className="public-arc" />

          <div className="public-card px-5 pb-5 pt-7 sm:px-8 sm:pb-7 sm:pt-8">
            <span aria-hidden="true" className="public-seal">
              <span className="public-seal-dot" />
            </span>

            <div className="text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#161d39]/70">
                Menfess Natal 2026
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold leading-tight text-[#161d39] sm:text-4xl">
                Kirim pesan Natal
              </h1>
              <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-[#161d39]/75 sm:text-[15px]">
                Tulis doa, ucapan, atau apresiasi. Pesanmu bisa dibacakan di sesi
                Menfess atau tampil di videotron.
              </p>
            </div>

            <div className="mt-5 border-t border-[#161d39]/15 pt-5">
              <SendMenfessForm maxLength={settings.max_message_length} />
            </div>
          </div>

          <p className="mt-3 text-center text-xs leading-relaxed text-[#f6f1ad]/70">
            Pesan yang melanggar aturan disembunyikan otomatis.
          </p>

          {latest.length > 0 && (
            <section className="mt-6" aria-labelledby="latest-heading">
              <div className="flex items-center justify-between gap-3">
                <h2
                  id="latest-heading"
                  className="font-display text-sm font-semibold text-[#f6f1ad]"
                >
                  Pesan terbaru
                </h2>
                <Link
                  href="/wall"
                  className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-[#d8cf74] hover:text-[#f6f1ad]"
                >
                  <span>Lihat semua pesan</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <ul className="mt-3 space-y-2">
                {latest.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-[#f6f1ad]/15 bg-[#1c2450]/60 px-4 py-3"
                  >
                    <p className="text-xs font-semibold text-[#d8cf74]">
                      {item.sender_name} &rarr; {item.recipient_name}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#d6e6e6]/80">
                      {item.message}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>

      <PublicFooter />
    </StarryBackground>
  );
}

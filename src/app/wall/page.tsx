import Link from "next/link";
import { StarryBackground } from "@/components/starry/StarryBackground";
import { PublicFooter, PublicHeader } from "@/components/public/PublicChrome";
import { StickySendBar } from "@/components/public/StickySendBar";
import { WallFeed } from "@/components/public/WallFeed";
import { getWallPage } from "@/lib/public-messages";
import { getSiteSettings } from "@/lib/settings";

export const revalidate = 60;

export default async function WallPage() {
  const [settings, { messages, nextCursor }] = await Promise.all([
    getSiteSettings(),
    getWallPage(null),
  ]);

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
            <WallFeed initial={{ messages, nextCursor }} />
          )}
        </div>
      </main>

      <PublicFooter />
      <StickySendBar />
    </StarryBackground>
  );
}

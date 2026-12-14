import { StarryBackground } from "@/components/starry/StarryBackground";
import { PublicFooter, PublicHeader } from "@/components/public/PublicChrome";
import { SendMenfessForm } from "@/components/public/SendMenfessForm";
import { getSiteSettings } from "@/lib/settings";

export async function MenfessFormScreen() {
  const settings = await getSiteSettings();

  return (
    <StarryBackground>
      <PublicHeader eventName={settings.event_name} />

      <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-10 sm:px-6 sm:py-14">
        <div className="relative mx-auto w-full max-w-xl animate-reveal">
          <span aria-hidden="true" className="public-arc" />

          <div className="public-card px-5 pb-6 pt-9 sm:px-8 sm:pb-8 sm:pt-10">
            <span aria-hidden="true" className="public-seal">
              <span className="public-seal-dot" />
            </span>

            <div className="text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#161d39]/70">
                Menfess Natal 2026
              </p>
              <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-[#161d39] sm:text-5xl">
                Kirim pesan Natal
              </h1>
              <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-[#161d39]/75 sm:text-base">
                Tulis doa, ucapan, atau apresiasi untuk seseorang. Pesanmu bisa
                dibacakan di sesi Menfess atau tampil di videotron.
              </p>
            </div>

            <div className="mt-7 border-t border-[#161d39]/15 pt-7">
              <SendMenfessForm maxLength={settings.max_message_length} />
            </div>
          </div>

          <p className="mt-4 text-center text-xs leading-relaxed text-[#f6f1ad]/70">
            Pesan diperiksa tim Multimedia sebelum dibacakan atau ditampilkan.
          </p>
        </div>
      </main>

      <PublicFooter />
    </StarryBackground>
  );
}

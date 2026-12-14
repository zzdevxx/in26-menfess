import { StarryBackground } from "@/components/starry/StarryBackground";
import { PublicFooter, PublicHeader } from "@/components/public/PublicChrome";
import { SendMenfessForm } from "@/components/public/SendMenfessForm";
import { getSiteSettings } from "@/lib/settings";

export async function MenfessFormScreen() {
  const settings = await getSiteSettings();

  return (
    <StarryBackground subtle>
      <PublicHeader eventName={settings.event_name} />

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="mx-auto w-full max-w-xl animate-reveal">
          <div className="mb-7 text-center">
            <p className="font-display text-[11px] font-semibold uppercase tracking-[0.32em] text-[#d8cf74]">
              Selamat Natal 2026
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-[0.04em] text-[#f6f1ad] sm:text-4xl">
              Kirim pesan Natal
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#d6e6e6]/85 sm:text-base">
              Tulis doa, ucapan, atau apresiasi untuk seseorang. Pesanmu bisa
              dibacakan di sesi Menfess atau tampil di videotron.
            </p>
            <div
              aria-hidden="true"
              className="mt-5 flex items-center justify-center gap-3"
            >
              <span className="h-px w-10 bg-gradient-to-r from-transparent to-[#d8cf74]/70" />
              <svg
                viewBox="0 0 24 24"
                className="h-3.5 w-3.5 text-[#d8cf74]"
                fill="currentColor"
              >
                <path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z" />
              </svg>
              <span className="h-px w-10 bg-gradient-to-l from-transparent to-[#d8cf74]/70" />
            </div>
          </div>

          <div className="glass-card rounded-3xl p-5 sm:p-8">
            <SendMenfessForm maxLength={settings.max_message_length} />
          </div>

          <p className="mt-4 text-center text-xs leading-relaxed text-[#d6e6e6]/60">
            Pesan diperiksa tim Multimedia sebelum dibacakan atau ditampilkan.
          </p>
        </div>
      </main>

      <PublicFooter />
    </StarryBackground>
  );
}

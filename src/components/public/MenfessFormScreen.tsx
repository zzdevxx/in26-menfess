import { StarryBackground } from "@/components/starry/StarryBackground";
import { PublicFooter, PublicHeader } from "@/components/public/PublicChrome";
import { SendMenfessForm } from "@/components/public/SendMenfessForm";
import { getSiteSettings } from "@/lib/settings";

export async function MenfessFormScreen() {
  const settings = await getSiteSettings();

  return (
    <StarryBackground>
      <PublicHeader eventName={settings.event_name} />

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="mx-auto w-full max-w-xl animate-reveal">
          <div className="mb-7 text-center">
            <span
              aria-hidden="true"
              className="mx-auto block h-px w-12 bg-[#d8cf74]"
            />
            <h1 className="mt-5 font-display text-3xl font-bold text-[#f6f1ad] sm:text-4xl">
              Kirim pesan Natal
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#d6e6e6]/80 sm:text-base">
              Tulis doa, ucapan, atau apresiasi untuk seseorang. Pesanmu bisa
              dibacakan di sesi Menfess atau tampil di videotron.
            </p>
          </div>

          <div className="surface-card rounded-2xl p-5 sm:p-8">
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

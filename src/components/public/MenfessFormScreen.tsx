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
          <div className="mb-6 text-center">
            <h1 className="font-display text-2xl font-bold tracking-[0.08em] text-[#f6f1ad] sm:text-3xl">
              KIRIM MENFESS
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#d6e6e6]/80">
              Tulis pesan, doa, atau ucapan kasih untuk seseorang di perayaan
              Natal UKK UNNES 2026.
            </p>
          </div>

          <div className="glass-card rounded-3xl p-5 sm:p-8">
            <SendMenfessForm maxLength={settings.max_message_length} />
          </div>

          <p className="mt-4 text-center text-[11px] leading-relaxed text-[#d6e6e6]/60">
            Pesan diperiksa tim Multimedia sebelum dibacakan atau ditampilkan.
          </p>
        </div>
      </main>

      <PublicFooter />
    </StarryBackground>
  );
}

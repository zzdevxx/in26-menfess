import { CheckCircle2 } from "lucide-react";
import { StarryBackground } from "@/components/starry/StarryBackground";
import { PublicFooter, PublicHeader } from "@/components/public/PublicChrome";
import { SuccessActions } from "@/components/public/SuccessActions";

export default function SuccessPage() {
  return (
    <StarryBackground subtle>
      <PublicHeader eventName="NATAL UKK UNNES 2026" />

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto w-full max-w-lg animate-reveal">
          <div className="glass-card rounded-3xl p-6 text-center sm:p-10">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl border border-[#d8cf74]/50 bg-[#24315e] text-[#f6f1ad]">
              <CheckCircle2 className="h-10 w-10" aria-hidden="true" />
            </div>

            <h1 className="font-display text-3xl font-bold tracking-wide text-[#f6f1ad] sm:text-4xl">
              Pesanmu sudah terkirim
            </h1>

            <p className="mt-4 text-sm leading-relaxed text-[#d6e6e6]/90 sm:text-base">
              Terima kasih sudah berbagi kasih dan sukacita di Natal ini.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#d6e6e6]/65">
              Tim Multimedia akan memeriksa pesanmu sebelum dibacakan atau
              ditampilkan di videotron.
            </p>

            <SuccessActions />
          </div>
        </div>
      </main>

      <PublicFooter />
    </StarryBackground>
  );
}

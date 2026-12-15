import { CheckCircle2 } from "lucide-react";
import { StarryBackground } from "@/components/starry/StarryBackground";
import { PublicFooter, PublicHeader } from "@/components/public/PublicChrome";
import { SuccessActions } from "@/components/public/SuccessActions";

export default function SuccessPage() {
  return (
    <StarryBackground>
      <PublicHeader eventName="NATAL UKK UNNES 2026" />

      <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-10 sm:px-6 sm:py-14">
        <div className="relative mx-auto w-full max-w-lg animate-reveal">
          <span aria-hidden="true" className="public-arc" />

          <div className="public-card px-5 pb-7 pt-10 text-center sm:px-10 sm:pb-10 sm:pt-12">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#161d39] text-[#d8cf74]">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </div>

            <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#161d39]/70">
              Menfess Natal 2026
            </p>

            <h1 className="mt-3 font-display text-3xl font-bold leading-tight text-[#161d39] sm:text-4xl">
              Pesanmu sudah terkirim
            </h1>

            <p className="mt-4 text-[15px] leading-relaxed text-[#161d39]/80 sm:text-base">
              Terima kasih sudah berbagi kasih dan sukacita di Natal ini.
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-[#161d39]/70">
              Pesanmu langsung masuk ke dinding. Tim Multimedia dapat
              menyembunyikan pesan yang melanggar aturan.
            </p>

            <SuccessActions />
          </div>
        </div>
      </main>

      <PublicFooter />
    </StarryBackground>
  );
}

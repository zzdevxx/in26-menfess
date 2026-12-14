import Link from "next/link";
import { CheckCircle2, Home, Send, Sparkles } from "lucide-react";
import { StarryBackground } from "@/components/starry/StarryBackground";
import { BrandCrest } from "@/components/starry/BrandCrest";

export default function SuccessPage() {
  return (
    <StarryBackground>
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6">
        <div className="mx-auto w-full max-w-lg animate-reveal">
          <div className="mb-6 text-center">
            <BrandCrest size="md" eventName="NATAL UKK UNNES 2026" />
          </div>

          <div className="glass-card rounded-3xl p-7 text-center sm:p-10">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-[#D8CE73]/50 bg-[#24305D] text-[#F5F1AD] shadow-[0_0_28px_rgba(245,241,173,0.28)]">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#7084D9]/35 bg-[#1b244b]/80 px-3 py-1 text-[11px] font-medium tracking-wider uppercase text-[#D8CE73]">
              <Sparkles className="h-3 w-3" />
              <span>Menfess Terkirim</span>
            </div>

            <h1 className="font-display text-2xl font-bold tracking-wide text-[#F5F1AD] sm:text-3xl">
              Your message has been received!
            </h1>

            <p className="mt-4 text-sm leading-relaxed text-[#D6E5E5]/90 sm:text-base">
              Terima kasih telah berbagi kasih dan sukacita di Natal ini.
            </p>

            <p className="mt-2 text-xs leading-relaxed text-[#D6E5E5]/65">
              Pesanmu sudah tersimpan dengan aman dan akan diperiksa oleh tim
              Multimedia sebelum masuk ke sesi pengundian.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                href="/"
                className="gold-glow-btn inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-bold tracking-wider uppercase sm:text-sm"
              >
                <Home className="h-4 w-4" />
                <span>Kembali ke Halaman Utama</span>
              </Link>

              <Link
                href="/send"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#7084D9]/45 bg-[#1b244b]/70 px-6 py-3 text-xs font-semibold text-[#D6E5E5] transition hover:border-[#D8CE73]/60 hover:text-[#F5F1AD] sm:text-sm"
              >
                <Send className="h-4 w-4" />
                <span>Kirim Pesan Lagi</span>
              </Link>
            </div>
          </div>
        </div>
      </main>
    </StarryBackground>
  );
}

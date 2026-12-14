import Link from "next/link";
import { Sparkles, Send, Clock, ShieldCheck, Stars } from "lucide-react";
import { StarryBackground } from "@/components/starry/StarryBackground";
import { BrandCrest } from "@/components/starry/BrandCrest";

export default function HomePage() {
  return (
    <StarryBackground>
      {/* Header */}
      <header className="w-full border-b border-[#D8CE73]/15 bg-[#131a36]/55 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D8CE73]/40 bg-[#24305D] text-[#F5F1AD] shadow-[0_0_16px_rgba(245,241,173,0.2)]">
              <Stars className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <p className="font-display text-xs sm:text-sm font-semibold tracking-[0.18em] text-[#F5F1AD]">
                NATAL UKK UNNES 2026
              </p>
              <p className="text-[11px] text-[#D6E5E5]/70">
                Starry Night Menfess
              </p>
            </div>
          </div>

          <Link
            href="/send"
            className="inline-flex items-center gap-2 rounded-full border border-[#D8CE73]/40 bg-[#24305D]/80 px-4 py-2 text-xs sm:text-sm font-semibold text-[#F5F1AD] transition hover:border-[#F5F1AD] hover:bg-[#4154A0]/60"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Kirim Pesan</span>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6 sm:py-20">
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center text-center animate-reveal">
          <div className="mb-6 animate-float-slow">
            <BrandCrest size="lg" eventName="NATAL UKK UNNES 2026" />
          </div>

          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#7084D9]/35 bg-[#24305D]/70 px-4 py-1.5 text-xs font-medium tracking-wider text-[#D6E5E5]">
            <Sparkles className="h-3.5 w-3.5 text-[#F5F1AD]" />
            <span>THEME: STARRY NIGHT</span>
          </div>

          <h1 className="font-display text-4xl font-bold tracking-[0.12em] text-[#F5F1AD] drop-shadow-[0_0_24px_rgba(245,241,173,0.28)] sm:text-6xl">
            SHARE YOUR MESSAGE
          </h1>

          <p className="mt-4 font-display text-lg italic tracking-wide text-[#D8CE73] sm:text-2xl">
            &ldquo;A little message can bring a lot of joy.&rdquo;
          </p>

          <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#D6E5E5]/90 sm:text-base">
            Mari berbagi pesan, kasih, dan sukacita dalam perayaan Natal UKK
            UNNES 2026.
          </p>

          <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row">
            <Link
              href="/send"
              className="gold-glow-btn inline-flex items-center justify-center gap-2.5 rounded-full px-8 py-4 text-sm font-bold tracking-[0.14em] uppercase sm:text-base"
            >
              <Send className="h-4 w-4" />
              <span>SEND A MESSAGE</span>
            </Link>
          </div>

          {/* Info Cards */}
          <div className="mt-12 grid w-full grid-cols-1 gap-4 text-left sm:grid-cols-2">
            <div className="glass-card rounded-2xl p-5">
              <div className="mb-2.5 flex items-center gap-2.5 text-[#F5F1AD]">
                <Clock className="h-5 w-5 text-[#D8CE73]" />
                <h2 className="font-display text-sm font-semibold tracking-wider uppercase">
                  Terbuka Sebelum &amp; Selama Acara
                </h2>
              </div>
              <p className="text-xs leading-relaxed text-[#D6E5E5]/80 sm:text-sm">
                Jemaat dapat mengirimkan pesan Menfess mulai sekarang maupun
                secara langsung selama perayaan Natal berlangsung.
              </p>
            </div>

            <div className="glass-card rounded-2xl p-5">
              <div className="mb-2.5 flex items-center gap-2.5 text-[#F5F1AD]">
                <ShieldCheck className="h-5 w-5 text-[#D8CE73]" />
                <h2 className="font-display text-sm font-semibold tracking-wider uppercase">
                  Aman &amp; Dapat Anonim
                </h2>
              </div>
              <p className="text-xs leading-relaxed text-[#D6E5E5]/80 sm:text-sm">
                Pilih tampil dengan namamu atau sebagai{" "}
                <span className="font-semibold text-[#F5F1AD]">Anonymous</span>.
                Setiap pesan dimoderasi sebelum sesi pengundian &amp; videotron.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#D8CE73]/15 bg-[#131a36]/70 py-6 text-center">
        <div className="mx-auto max-w-5xl px-4">
          <p className="font-display text-xs tracking-[0.2em] text-[#D8CE73]">
            MENFESS — NATAL UKK UNNES 2026
          </p>
          <p className="mt-1.5 text-xs text-[#D6E5E5]/60">
            Unit Kegiatan Kerohanian Universitas Negeri Semarang &bull; Starry
            Night Celebration
          </p>
        </div>
      </footer>
    </StarryBackground>
  );
}

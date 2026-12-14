import Link from "next/link";
import { Send, Stars } from "lucide-react";
import { StarryBackground } from "@/components/starry/StarryBackground";

export default function HomePage() {
  return (
    <StarryBackground>
      <header className="w-full border-b border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D8CE73]/40 bg-[#24305D] text-[#F5F1AD]">
              <Stars className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="whitespace-nowrap font-display text-xs font-semibold tracking-[0.18em] text-[#F5F1AD] sm:text-sm">
                NATAL UKK UNNES 2026
              </p>
              <p className="text-[11px] text-[#D6E5E5]/70">
                Starry Night Menfess
              </p>
            </div>
          </div>

          <Link
            href="/send"
            className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap text-sm font-semibold text-[#F5F1AD] underline-offset-4 transition hover:text-white hover:underline hover:decoration-[#D8CE73]"
          >
            Kirim pesan
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-16 sm:px-6 sm:py-24">
        <div className="animate-reveal">
          <div className="flex items-center gap-4">
            <span aria-hidden="true" className="h-px w-10 bg-[#D8CE73]" />
            <p className="text-xs font-semibold tracking-[0.22em] text-[#D8CE73] uppercase">
              Natal UKK Unnes 2026
            </p>
          </div>

          <h1 className="mt-6 max-w-3xl font-display text-5xl leading-[1.05] font-bold text-[#F5F1AD] [text-wrap:balance] sm:text-7xl">
            Share your message
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#D6E5E5]/90">
            &ldquo;A little message can bring a lot of joy.&rdquo;
          </p>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#D6E5E5]/80 sm:text-base">
            Mari berbagi pesan, kasih, dan sukacita dalam perayaan Natal UKK
            Unnes 2026.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link
              href="/send"
              className="gold-glow-btn inline-flex min-h-12 items-center justify-center gap-2.5 px-7 py-3.5 text-sm font-bold tracking-wide"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>Kirim pesan</span>
            </Link>
            <Link
              href="/presentation"
              className="inline-flex min-h-12 items-center text-sm font-semibold text-[#D6E5E5]/85 underline-offset-4 transition hover:text-[#F5F1AD] hover:underline hover:decoration-[#D8CE73]"
            >
              Lihat layar acara
            </Link>
          </div>
        </div>
      </main>

      <section
        aria-label="Informasi menfess"
        className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6"
      >
        <div className="grid gap-6 border-t border-white/10 py-7 sm:grid-cols-[3.5rem_1fr] sm:gap-4">
          <span aria-hidden="true" className="font-display text-xl font-bold text-[#D8CE73]">
            01
          </span>
          <div className="max-w-2xl">
            <h2 className="text-lg font-semibold text-[#F5F1AD]">
              Terbuka sebelum dan selama acara
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#D6E5E5]/80">
              Jemaat dapat mengirimkan pesan Menfess mulai sekarang maupun
              secara langsung selama perayaan Natal berlangsung.
            </p>
          </div>
        </div>

        <div className="grid gap-6 border-t border-white/10 py-7 sm:grid-cols-[3.5rem_1fr] sm:gap-4">
          <span aria-hidden="true" className="font-display text-xl font-bold text-[#D8CE73]">
            02
          </span>
          <div className="max-w-2xl">
            <h2 className="text-lg font-semibold text-[#F5F1AD]">
              Tampil dengan nama, atau anonim
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#D6E5E5]/80">
              Pilih tampil dengan namamu atau sebagai{" "}
              <span className="font-semibold text-[#F5F1AD]">Anonymous</span>.
              Setiap pesan dimoderasi sebelum sesi pengundian dan videotron.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-xs text-[#D6E5E5]/70 sm:px-6">
          <p className="font-display tracking-[0.18em] text-[#D8CE73]">
            MENFESS: Natal UKK Unnes 2026
          </p>
          <p>Starry Night Celebration</p>
        </div>
      </footer>
    </StarryBackground>
  );
}

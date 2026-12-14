import Link from "next/link";
import { StarryBackground } from "@/components/starry/StarryBackground";

export default function SuccessPage() {
  return (
    <StarryBackground>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-16 sm:px-6 sm:py-24">
        <div className="max-w-2xl animate-reveal">
          <div className="flex items-center gap-4">
            <span aria-hidden="true" className="h-px w-10 bg-[#D8CE73]" />
            <p className="text-xs font-semibold tracking-[0.22em] text-[#D8CE73] uppercase">
              Menfess terkirim
            </p>
          </div>

          <h1 className="mt-6 font-display text-4xl leading-[1.08] font-bold text-[#F5F1AD] [text-wrap:balance] sm:text-5xl">
            Pesanmu sudah kami terima
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-[#D6E5E5]/85">
            Terima kasih telah berbagi kasih dan sukacita di Natal ini.
            Pesanmu sudah tersimpan dan akan diperiksa oleh tim Multimedia
            sebelum masuk ke sesi pengundian.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link
              href="/send"
              className="gold-glow-btn inline-flex min-h-12 items-center justify-center px-7 py-3.5 text-sm font-bold"
            >
              Kirim pesan lain
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-12 items-center text-sm font-semibold text-[#D6E5E5]/85 underline-offset-4 transition hover:text-[#F5F1AD] hover:underline hover:decoration-[#D8CE73]"
            >
              Kembali ke beranda
            </Link>
          </div>
        </div>
      </main>
    </StarryBackground>
  );
}

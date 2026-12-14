import Link from "next/link";
import { StarryBackground } from "@/components/starry/StarryBackground";

export default function NotFound() {
  return (
    <StarryBackground>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-16 sm:px-6 sm:py-24">
        <div className="animate-reveal">
          <div className="flex items-center gap-4">
            <span aria-hidden="true" className="h-px w-10 bg-[#D8CE73]" />
            <p className="text-xs font-semibold tracking-[0.22em] text-[#D8CE73] uppercase">
              Halaman tidak ditemukan
            </p>
          </div>

          <h1 className="mt-8 font-display text-7xl font-bold text-[#F5F1AD] sm:text-8xl">
            404
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-[#D6E5E5]/85">
            Alamat ini tidak ada di perayaan kami. Kembali ke halaman utama
            untuk mengirim pesan atau melihat layar acara.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link
              href="/"
              className="gold-glow-btn inline-flex min-h-12 items-center justify-center px-7 py-3.5 text-sm font-bold"
            >
              Kembali ke beranda
            </Link>
            <Link
              href="/send"
              className="inline-flex min-h-12 items-center text-sm font-semibold text-[#D6E5E5]/85 underline-offset-4 transition hover:text-[#F5F1AD] hover:underline hover:decoration-[#D8CE73]"
            >
              Kirim pesan
            </Link>
          </div>
        </div>
      </main>
    </StarryBackground>
  );
}

import Link from "next/link";
import { StarryBackground } from "@/components/starry/StarryBackground";

export default function NotFound() {
  return (
    <StarryBackground>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-16 sm:px-6 sm:py-24">
        <div className="animate-reveal">
          <p className="text-sm text-[#d6e6e6]/60">Halaman tidak ditemukan</p>

          <h1 className="mt-4 font-display text-7xl font-bold text-[#f6f1ad] sm:text-8xl">
            404
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-[#d6e6e6]/80">
            Alamat ini tidak ada di perayaan kami. Kembali ke form untuk
            mengirim pesan Menfess.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link
              href="/"
              className="gold-glow-btn inline-flex min-h-12 items-center justify-center rounded-xl px-7 py-3.5 text-sm font-bold"
            >
              Kembali ke form Menfess
            </Link>
          </div>
        </div>
      </main>
    </StarryBackground>
  );
}

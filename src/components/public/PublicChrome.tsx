import Link from "next/link";
import { withBasePath } from "@/lib/site";

export function PublicHeader({ eventName }: { eventName: string }) {
  return (
    <header className="w-full border-b border-white/20">
      <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex min-h-11 items-center gap-3">
          <img
            src={withBasePath("/ukk-logo-128.webp")}
            alt=""
            width={128}
            height={128}
            className="h-11 w-11 shrink-0 object-contain"
          />
          <span className="leading-tight">
            <span className="block font-display text-xs font-semibold text-white sm:text-sm">
              {eventName}
            </span>
            <span className="block text-xs text-white/75">
              Menfess Natal 2026
            </span>
          </span>
        </Link>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="w-full border-t border-[#141414]/15 py-6 text-center">
      <p className="font-display text-xs font-semibold tracking-[0.14em] text-[#141414]">
        SELAMAT NATAL 2026
      </p>
      <p className="mt-1.5 text-xs text-[#141414]/70">
        UKK UNNES &middot; Universitas Negeri Semarang
      </p>
    </footer>
  );
}

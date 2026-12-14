import Link from "next/link";
import { withBasePath } from "@/lib/site";

export function PublicHeader({ eventName }: { eventName: string }) {
  return (
    <header className="w-full border-b border-[#d8cf74]/20 bg-[#161d39]">
      <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex min-h-11 items-center gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#d8cf74]/50 bg-[#f6f1ad] p-1.5">
            <img
              src={withBasePath("/ukk-logo.png")}
              alt=""
              width={512}
              height={517}
              className="h-full w-full object-contain"
            />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-xs font-semibold text-[#f6f1ad] sm:text-sm">
              {eventName}
            </span>
            <span className="block text-xs text-[#d6e6e6]/60">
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
    <footer className="w-full border-t border-[#d8cf74]/20 bg-[#161d39] py-6 text-center">
      <p className="font-display text-xs tracking-[0.14em] text-[#d8cf74]">
        SELAMAT NATAL 2026
      </p>
      <p className="mt-1.5 text-xs text-[#d6e6e6]/60">
        UKK UNNES &middot; Universitas Negeri Semarang
      </p>
    </footer>
  );
}

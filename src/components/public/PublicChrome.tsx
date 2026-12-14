import Link from "next/link";
import { withBasePath } from "@/lib/site";

export function PublicHeader({ eventName }: { eventName: string }) {
  return (
    <header className="w-full border-b border-[#d8cf74]/15 bg-[#161d39]/70 backdrop-blur-md">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex min-h-11 items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#d6e6e6] p-1.5 ring-1 ring-[#d8cf74]/40">
            <img
              src={withBasePath("/ukk-logo.png")}
              alt=""
              width={512}
              height={517}
              className="h-full w-full object-contain"
            />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-[11px] font-semibold tracking-[0.16em] text-[#f6f1ad] sm:text-xs">
              {eventName}
            </span>
            <span className="block text-[11px] text-[#d6e6e6]/70">
              Menfess Natal 2026
            </span>
          </span>
        </Link>
        <span className="shrink-0 rounded-full border border-[#7084da]/35 bg-[#24315e]/80 px-3 py-1 text-[11px] font-medium text-[#d6e6e6]">
          Form Menfess
        </span>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="w-full border-t border-[#d8cf74]/15 bg-[#161d39]/70 py-5 text-center">
      <p className="font-display text-[11px] tracking-[0.18em] text-[#d8cf74]">
        UKK UNNES &bull; NATAL 2026
      </p>
      <p className="mt-1 text-[11px] text-[#d6e6e6]/65">
        Unit Kerohanian Kristen Universitas Negeri Semarang
      </p>
    </footer>
  );
}

import Link from "next/link";
import { PenLine } from "lucide-react";

/** Mobile-friendly shortcut back to the main form. Not shown on thread pages. */
export function StickySendBar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#161d39]/25 bg-[#f6f1ad] px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
      <div className="mx-auto w-full max-w-xl">
        <Link
          href="/"
          className="ink-btn inline-flex min-h-12 w-full items-center justify-center gap-2 px-5 py-3 text-sm font-semibold"
        >
          <PenLine className="h-4 w-4" aria-hidden="true" />
          <span>Kirim pesan Natal</span>
        </Link>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { Send } from "lucide-react";

export function SuccessActions() {
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <p className="mt-8 rounded-xl border border-[#7084da]/30 bg-[#161d39]/70 px-4 py-3 text-sm text-[#d6e6e6]/85">
        Terima kasih. Sampai jumpa di perayaan Natal UKK UNNES 2026.
      </p>
    );
  }

  return (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
      <Link
        href="/send"
        className="gold-glow-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-6 py-3 text-xs font-bold uppercase tracking-wider sm:text-sm"
      >
        <Send className="h-4 w-4" aria-hidden="true" />
        <span>Kirim pesan lagi</span>
      </Link>
      <button
        type="button"
        onClick={() => setDone(true)}
        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#7084da]/40 px-6 py-3 text-xs font-semibold text-[#d6e6e6]/85 transition hover:border-[#d8cf74]/60 hover:text-[#f6f1ad] sm:text-sm"
      >
        Selesai
      </button>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function SuccessActions() {
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <p className="mt-8 radius-coupled border border-[#141414]/20 bg-[#141414]/5 px-4 py-3 text-sm text-[#141414]/85">
        Terima kasih. Sampai jumpa di perayaan Natal UKK UNNES 2026.
      </p>
    );
  }

  return (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
      <Link
        href="/send"
        className="ink-btn inline-flex min-h-14 items-center justify-center px-6 py-4 text-sm font-semibold"
      >
        Kirim pesan lagi
      </Link>
      <Link
        href="/wall"
        className="ink-btn-outline inline-flex min-h-14 items-center justify-center gap-2 px-6 py-4 text-sm font-semibold"
      >
        <span>Lihat dinding pesan</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
      <button
        type="button"
        onClick={() => setDone(true)}
        className="ink-btn-outline inline-flex min-h-14 items-center justify-center px-6 py-4 text-sm font-semibold"
      >
        Selesai
      </button>
    </div>
  );
}

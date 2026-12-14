"use client";

import { useState } from "react";
import Link from "next/link";

export function SuccessActions() {
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <p className="mt-8 rounded-xl border border-[#161d39]/20 bg-[#161d39]/5 px-4 py-3 text-sm text-[#161d39]/85">
        Terima kasih. Sampai jumpa di perayaan Natal UKK UNNES 2026.
      </p>
    );
  }

  return (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
      <Link
        href="/send"
        className="ink-btn inline-flex min-h-14 items-center justify-center px-6 py-4 text-sm font-semibold"
      >
        Kirim pesan lagi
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

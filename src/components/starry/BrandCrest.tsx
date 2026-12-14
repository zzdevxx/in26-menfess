import React from "react";

export function BrandCrest({
  size = "md",
  eventName = "NATAL UKK UNNES 2026",
}: {
  size?: "sm" | "md" | "lg";
  eventName?: string;
}) {
  const iconSize = size === "sm" ? "w-7 h-7" : size === "lg" ? "w-14 h-14" : "w-10 h-10";

  return (
    <div className="inline-flex flex-col items-center gap-2 select-none">
      <div
        className={`${iconSize} relative flex items-center justify-center rounded-full border border-[#D8CE73]/40 bg-[#24305D]/80 shadow-[0_0_24px_rgba(245,241,173,0.22)]`}
      >
        <svg
          viewBox="0 0 48 48"
          className="w-3/4 h-3/4 text-[#F5F1AD]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M24 3L27.2 19.8L44 24L27.2 28.2L24 45L20.8 28.2L4 24L20.8 19.8L24 3Z"
            fill="url(#starGold)"
          />
          <circle cx="11" cy="11" r="1.5" fill="#D6E5E5" opacity="0.85" />
          <circle cx="37" cy="12" r="1.2" fill="#F5F1AD" opacity="0.9" />
          <circle cx="36" cy="37" r="1.5" fill="#D6E5E5" opacity="0.75" />
          <defs>
            <linearGradient id="starGold" x1="4" y1="3" x2="44" y2="45" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F5F1AD" />
              <stop offset="1" stopColor="#D8CE73" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold tracking-[0.26em] uppercase text-[#D8CE73]">
        <span className="h-[1px] w-6 bg-gradient-to-r from-transparent to-[#D8CE73]/70" />
        <span>{eventName}</span>
        <span className="h-[1px] w-6 bg-gradient-to-l from-transparent to-[#D8CE73]/70" />
      </div>
    </div>
  );
}

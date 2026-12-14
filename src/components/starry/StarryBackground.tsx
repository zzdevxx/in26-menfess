import React from "react";

interface StarSpec {
  left: string;
  top: string;
  size: number;
  delay: string;
  duration: string;
  gold?: boolean;
}

const STARS: StarSpec[] = [
  { left: "6%", top: "12%", size: 2, delay: "0s", duration: "4.2s" },
  { left: "14%", top: "28%", size: 3, delay: "1.1s", duration: "5.0s", gold: true },
  { left: "22%", top: "9%", size: 2, delay: "2.3s", duration: "3.8s" },
  { left: "31%", top: "21%", size: 1.5, delay: "0.7s", duration: "4.6s" },
  { left: "42%", top: "14%", size: 2.5, delay: "1.8s", duration: "5.2s", gold: true },
  { left: "54%", top: "8%", size: 2, delay: "0.3s", duration: "4.4s" },
  { left: "65%", top: "19%", size: 3, delay: "2.7s", duration: "4.8s", gold: true },
  { left: "74%", top: "11%", size: 1.5, delay: "1.4s", duration: "3.9s" },
  { left: "84%", top: "25%", size: 2.5, delay: "0.9s", duration: "5.1s" },
  { left: "92%", top: "14%", size: 2, delay: "2.1s", duration: "4.1s", gold: true },
  { left: "10%", top: "55%", size: 2, delay: "1.5s", duration: "4.7s" },
  { left: "26%", top: "68%", size: 2.5, delay: "0.4s", duration: "5.4s", gold: true },
  { left: "48%", top: "77%", size: 2, delay: "2.9s", duration: "4.3s" },
  { left: "71%", top: "62%", size: 1.5, delay: "1.2s", duration: "3.7s" },
  { left: "88%", top: "72%", size: 2.5, delay: "0.6s", duration: "5.0s", gold: true },
  { left: "18%", top: "86%", size: 2, delay: "2.2s", duration: "4.5s" },
  { left: "60%", top: "90%", size: 2, delay: "1.7s", duration: "4.9s" },
  { left: "80%", top: "88%", size: 3, delay: "0.8s", duration: "5.3s" },
];

export function StarryBackground({
  subtle = false,
  className = "",
  children,
}: {
  subtle?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={`relative starry-surface overflow-x-hidden ${className}`}>
      {/* Ambient nebula glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div
          className="absolute -top-32 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full blur-[120px]"
          style={{
            background: subtle
              ? "radial-gradient(circle, rgba(112,132,217,0.16), transparent 70%)"
              : "radial-gradient(circle, rgba(112,132,217,0.24), transparent 70%)",
          }}
        />
        <div
          className="absolute bottom-[-120px] right-[-80px] w-[460px] h-[460px] rounded-full blur-[130px]"
          style={{
            background: "radial-gradient(circle, rgba(216,206,115,0.10), transparent 70%)",
          }}
        />

        {/* Twinkling starfield */}
        {STARS.map((star, idx) => (
          <span
            key={idx}
            className="absolute rounded-full animate-twinkle"
            style={
              {
                left: star.left,
                top: star.top,
                width: `${star.size}px`,
                height: `${star.size}px`,
                backgroundColor: star.gold ? "#F5F1AD" : "#D6E5E5",
                boxShadow: star.gold
                  ? "0 0 8px rgba(245,241,173,0.75)"
                  : "0 0 6px rgba(214,229,229,0.55)",
                "--twinkle-delay": star.delay,
                "--twinkle-duration": star.duration,
              } as React.CSSProperties
            }
          />
        ))}

        {/* Decorative 4-point star accents */}
        {!subtle && (
          <>
            <svg
              className="absolute top-[16%] left-[12%] w-5 h-5 text-[#F5F1AD]/60 animate-twinkle"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z" />
            </svg>
            <svg
              className="absolute top-[22%] right-[14%] w-6 h-6 text-[#D8CE73]/55 animate-twinkle"
              style={{ "--twinkle-delay": "1.6s" } as React.CSSProperties}
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z" />
            </svg>
            <svg
              className="absolute bottom-[18%] left-[16%] w-4 h-4 text-[#D6E5E5]/40 animate-twinkle"
              style={{ "--twinkle-delay": "2.4s" } as React.CSSProperties}
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z" />
            </svg>
          </>
        )}
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">{children}</div>
    </div>
  );
}

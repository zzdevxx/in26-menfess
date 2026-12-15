import React from "react";

interface Sparkle {
  left: number;
  top: number;
  size: number;
  baseScale: number;
  duration: number;
  delay: number;
  peakOpacity: number;
  color: string;
}

const SPARKLE_COLORS = ["#ffffff", "#f6f1ad", "#d8cf74"];
const SPARKLE_COUNT = 106;

/**
 * Deterministic pseudo-random sparkles: the same seed renders identical stars
 * on the server and the client, so there is no hydration mismatch and the field
 * never jumps between reloads.
 */
function makeSparkles(count: number): Sparkle[] {
  let seed = 20261225;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const round = (value: number, digits = 1) => {
    const factor = 10 ** digits;
    return Math.round(value * factor) / factor;
  };

  return Array.from({ length: count }, () => ({
    left: round(random() * 100),
    top: round(random() * 62),
    size: 6 + Math.round(random() * 12),
    baseScale: round((0.7 + random() * 0.6) * 1.5, 2),
    duration: round(3 + random() * 3),
    delay: -round(random() * 6),
    peakOpacity: round(0.7 + random() * 0.3, 2),
    color: SPARKLE_COLORS[Math.floor(random() * SPARKLE_COLORS.length)],
  }));
}

const SPARKLES = makeSparkles(SPARKLE_COUNT);

type SparkleStyle = React.CSSProperties & Record<`--${string}`, string | number>;

/**
 * Starry Night stage: royal blue at the top fading into starlight gold, with
 * twinkling star layers behind the content. Small far stars are CSS dot layers;
 * the foreground four-point sparkles are inline SVG with a synchronized
 * breath-and-fade animation (see `sparkleBreath` in globals.css).
 */
export function StarryBackground({
  className = "",
  variant = "default",
  children,
}: {
  className?: string;
  variant?: "default" | "tail";
  children?: React.ReactNode;
}) {
  return (
    <div
      className={`public-sky relative overflow-x-hidden ${
        variant === "tail" ? "public-sky--tail" : ""
      } ${className}`}
    >
      <div className="starry-night" aria-hidden="true">
        {SPARKLES.map((sparkle, index) => {
          const style: SparkleStyle = {
            left: `${sparkle.left}%`,
            top: `${sparkle.top}%`,
            width: sparkle.size,
            height: sparkle.size,
            color: sparkle.color,
            "--base-scale": sparkle.baseScale,
            "--twinkle-duration": `${sparkle.duration}s`,
            "--twinkle-delay": `${sparkle.delay}s`,
            "--peak-opacity": sparkle.peakOpacity,
          };
          return (
            <span key={index} className="sparkle" style={style}>
              <svg
                viewBox="0 0 24 24"
                width="100%"
                height="100%"
                fill="currentColor"
                focusable="false"
              >
                <path d="M12 0C12 8 16 12 24 12C16 12 12 16 12 24C12 16 8 12 0 12C8 12 12 8 12 0Z" />
              </svg>
            </span>
          );
        })}
      </div>
      <div className="relative z-10 flex min-h-screen flex-col">{children}</div>
    </div>
  );
}

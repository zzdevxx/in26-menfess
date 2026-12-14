"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import {
  createBrowserSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";

interface LivePresentationPayload {
  is_published: boolean;
  show_draw_number: boolean;
  draw_number: number | null;
  recipient_name: string | null;
  sender_display: string | null;
  message_text: string | null;
  updated_at?: string;
}

const VIDEOTRON_STARS = [
  { left: "4%", top: "14%", size: 4, gold: true },
  { left: "9%", top: "76%", size: 3, gold: false },
  { left: "15%", top: "24%", size: 5, gold: true },
  { left: "21%", top: "82%", size: 3, gold: false },
  { left: "28%", top: "12%", size: 3, gold: false },
  { left: "36%", top: "88%", size: 4, gold: true },
  { left: "47%", top: "10%", size: 3, gold: false },
  { left: "58%", top: "89%", size: 3, gold: false },
  { left: "68%", top: "13%", size: 4, gold: true },
  { left: "77%", top: "80%", size: 3, gold: false },
  { left: "84%", top: "22%", size: 5, gold: true },
  { left: "91%", top: "74%", size: 4, gold: false },
  { left: "95%", top: "18%", size: 4, gold: true },
];

function getMessageFontSize(length: number): number {
  if (length <= 75) return 54;
  if (length <= 150) return 44;
  if (length <= 240) return 36;
  if (length <= 340) return 30;
  return 26;
}

export function VideotronStage({
  initialState,
  eventName,
}: {
  initialState: LivePresentationPayload;
  eventName: string;
}) {
  const [state, setState] = useState<LivePresentationPayload>(initialState);
  const [scale, setScale] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);

  const fetchLatest = useCallback(async () => {
    try {
      const res = await fetch("/api/presentation/current", {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as LivePresentationPayload;
        setState(data);
      }
    } catch {
      // Keep current display during transient offline hiccups
    }
  }, []);

  // Scale exact 2400x720 (10:3) stage proportionally to any LED or preview screen
  useEffect(() => {
    const updateScale = () => {
      const wScale = window.innerWidth / 2400;
      const hScale = window.innerHeight / 720;
      setScale(Math.min(wScale, hScale));
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  // Auto-hide fullscreen control on idle
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const onMove = () => {
      setShowControls(true);
      clearTimeout(timer);
      timer = setTimeout(() => setShowControls(false), 2600);
    };
    onMove();
    window.addEventListener("mousemove", onMove);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Supabase Realtime + safe fallback poll
  useEffect(() => {
    let pollId: ReturnType<typeof setInterval> | null = null;
    pollId = setInterval(fetchLatest, 6000);

    if (!isSupabaseConfigured()) {
      return () => {
        if (pollId) clearInterval(pollId);
      };
    }

    const supabase = createBrowserSupabaseClient();
    const channel = supabase
      .channel("videotron-presentation-state")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "presentation_state",
          filter: "id=eq.1",
        },
        (payload) => {
          const next = payload.new as LivePresentationPayload | undefined;
          if (next) {
            setState(next);
          } else {
            fetchLatest();
          }
        }
      )
      .subscribe();

    return () => {
      if (pollId) clearInterval(pollId);
      supabase.removeChannel(channel);
    };
  }, [fetchLatest]);

  async function toggleFullscreen() {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen().catch(() => undefined);
    } else {
      await document.exitFullscreen().catch(() => undefined);
    }
  }

  const msgText = state.message_text || "";
  const msgFontSize = getMessageFontSize(msgText.length);

  return (
    <div className="relative flex h-screen w-screen items-center justify-center overflow-hidden bg-[#0a0f24] select-none">
      {/* Subtle Fullscreen Toggle (auto-hides) */}
      <button
        type="button"
        onClick={toggleFullscreen}
        className={`fixed bottom-4 right-4 z-50 inline-flex items-center gap-2 rounded-full border border-[#D8CE73]/40 bg-[#182246]/90 px-4 py-2 text-xs font-semibold text-[#F5F1AD] shadow-lg backdrop-blur-md transition-opacity duration-300 ${
          showControls ? "opacity-90 hover:opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        {isFullscreen ? (
          <>
            <Minimize2 className="h-3.5 w-3.5" />
            <span>Exit Fullscreen</span>
          </>
        ) : (
          <>
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Fullscreen (10:3)</span>
          </>
        )}
      </button>

      {/* Fixed 2400 x 720 (10:3) LED Videotron Canvas */}
      <div
        style={{
          width: "2400px",
          height: "720px",
          transform: `scale(${scale})`,
          transformOrigin: "center center",
        }}
        className="relative shrink-0 overflow-hidden"
      >
        <div
          className="relative flex h-full w-full flex-col justify-between px-[120px] py-[56px]"
          style={{
            background:
              "radial-gradient(ellipse 65% 70% at 50% 0%, rgba(112, 132, 217, 0.32), transparent 72%), radial-gradient(ellipse 45% 60% at 15% 85%, rgba(65, 84, 160, 0.35), transparent 65%), radial-gradient(ellipse 45% 60% at 88% 82%, rgba(216, 206, 115, 0.14), transparent 65%), linear-gradient(155deg, #111834 0%, #24305D 50%, #151e42 100%)",
          }}
        >
          {/* Outer Starry Frame */}
          <div className="pointer-events-none absolute inset-[26px] rounded-[34px] border-2 border-[#D8CE73]/35 shadow-[inset_0_0_60px_rgba(245,241,173,0.08)]" />

          {/* Starfield Ornaments */}
          {VIDEOTRON_STARS.map((s, idx) => (
            <span
              key={idx}
              className="pointer-events-none absolute rounded-full"
              style={{
                left: s.left,
                top: s.top,
                width: `${s.size}px`,
                height: `${s.size}px`,
                backgroundColor: s.gold ? "#F5F1AD" : "#D6E5E5",
                boxShadow: s.gold
                  ? "0 0 14px rgba(245,241,173,0.9)"
                  : "0 0 10px rgba(214,229,229,0.7)",
              }}
            />
          ))}

          {/* Decorative 4-point Stars */}
          <svg
            className="pointer-events-none absolute left-[72px] top-[64px] h-11 w-11 text-[#F5F1AD]/85"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z" />
          </svg>
          <svg
            className="pointer-events-none absolute right-[72px] bottom-[64px] h-11 w-11 text-[#D8CE73]/80"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z" />
          </svg>

          {/* Top Header */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-5">
              <span className="h-[2px] w-16 bg-gradient-to-r from-transparent to-[#D8CE73]" />
              <p className="font-display text-[26px] font-bold tracking-[0.28em] text-[#D8CE73]">
                {eventName}
              </p>
              <span className="h-[2px] w-16 bg-gradient-to-l from-transparent to-[#D8CE73]" />
            </div>

            {state.is_published && state.show_draw_number && state.draw_number ? (
              <div className="rounded-full border border-[#D8CE73]/50 bg-[#131a36]/75 px-7 py-2 font-display text-[22px] font-bold tracking-[0.18em] text-[#F5F1AD]">
                MENFESS #{String(state.draw_number).padStart(3, "0")}
              </div>
            ) : (
              <div className="font-display text-[22px] tracking-[0.24em] text-[#7084D9]">
                STARRY NIGHT EDITION
              </div>
            )}
          </div>

          {/* Center Message Area */}
          {state.is_published && state.message_text ? (
            <div
              key={state.updated_at || state.message_text}
              className="relative z-10 my-auto flex flex-col items-center justify-center px-12 text-center animate-reveal"
            >
              <p className="font-display text-[22px] font-semibold tracking-[0.34em] text-[#7084D9]">
                A MESSAGE FOR YOU
              </p>

              <h1 className="mt-2 font-display text-[46px] font-bold tracking-wide text-[#F5F1AD] drop-shadow-[0_0_20px_rgba(245,241,173,0.3)]">
                To: {state.recipient_name}
              </h1>

              <p
                style={{
                  fontSize: `${msgFontSize}px`,
                  lineHeight: 1.38,
                  overflowWrap: "anywhere",
                }}
                className="mt-6 max-w-[1960px] font-medium text-[#D6E5E5]"
              >
                &ldquo;{msgText}&rdquo;
              </p>
            </div>
          ) : (
            <div className="relative z-10 my-auto flex flex-col items-center justify-center text-center">
              <h1 className="font-display text-[68px] font-bold tracking-[0.18em] text-[#F5F1AD] drop-shadow-[0_0_32px_rgba(245,241,173,0.35)]">
                SHARE YOUR MESSAGE
              </h1>
              <p className="mt-4 font-display text-[32px] italic tracking-wider text-[#D8CE73]">
                &ldquo;A little message can bring a lot of joy.&rdquo;
              </p>
            </div>
          )}

          {/* Bottom Footer */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="text-[22px] tracking-[0.16em] text-[#D6E5E5]/65">
              MENFESS &bull; UKK UNNES 2026
            </div>

            {state.is_published && state.sender_display ? (
              <div className="font-display text-[30px] font-semibold tracking-wider text-[#D8CE73]">
                From:{" "}
                <span className="text-[#F5F1AD]">{state.sender_display}</span>
              </div>
            ) : (
              <div className="font-display text-[24px] tracking-[0.2em] text-[#D8CE73]/80">
                STARRY NIGHT CELEBRATION
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

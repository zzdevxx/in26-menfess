"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  CheckCircle2,
  XCircle,
  ArrowRight,
  BookOpenCheck,
  ImageDown,
  MonitorPlay,
  Loader2,
  Wand2,
  Stars,
} from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";
import type { MessageRecord } from "@/types/database";
import { apiFetch } from "@/lib/api";

interface DrawCandidate {
  id: string;
  sender_name: string;
  is_anonymous: boolean;
  recipient_name: string;
  message: string;
  created_at?: string;
}

interface RecentDrawItem {
  id: string;
  message_id: string;
  draw_number: number;
  drawn_at: string;
  read_at: string | null;
  message: MessageRecord;
}

export function RandomDrawConsole({
  anonymousLabel,
}: {
  anonymousLabel: string;
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [availableCount, setAvailableCount] = useState(0);
  const [recentDraws, setRecentDraws] = useState<RecentDrawItem[]>([]);
  const [loadingState, setLoadingState] = useState(true);

  const [drawPhase, setDrawPhase] = useState<
    "idle" | "animating" | "reserved" | "confirmed"
  >("idle");
  const [activeDrawId, setActiveDrawId] = useState<string | null>(null);
  const [candidate, setCandidate] = useState<DrawCandidate | null>(null);
  const [confirmedDrawNumber, setConfirmedDrawNumber] = useState<number | null>(
    null
  );
  const [isMarkedRead, setIsMarkedRead] = useState(false);
  const [enableAnimation, setEnableAnimation] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadDrawState = useCallback(async () => {
    setLoadingState(true);
    try {
      const res = await apiFetch("/api/admin/draw");
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal memuat status Draw.", "error");
        setLoadingState(false);
        return;
      }

      setAvailableCount(data.availableCount ?? 0);
      setRecentDraws(data.recentDraws ?? []);

      if (data.activeReservation?.drawId && data.activeReservation?.message) {
        setActiveDrawId(data.activeReservation.drawId);
        setCandidate(data.activeReservation.message);
        setDrawPhase("reserved");
      }
    } catch {
      showToast("Gagal terhubung ke server.", "error");
    } finally {
      setLoadingState(false);
    }
  }, [showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadDrawState();
    }, 0);
    return () => clearTimeout(t);
  }, [loadDrawState]);

  async function handleDrawRandom() {
    setBusy(true);
    try {
      const res = await apiFetch("/api/admin/draw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reserve" }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Tidak ada pesan yang siap diundi.", "warning");
        setBusy(false);
        return;
      }

      if (enableAnimation) {
        setDrawPhase("animating");
        await new Promise((resolve) => setTimeout(resolve, 1400));
      }

      setActiveDrawId(data.drawId);
      setCandidate(data.candidate);
      setConfirmedDrawNumber(null);
      setIsMarkedRead(false);
      setDrawPhase("reserved");
    } catch {
      showToast("Terjadi kesalahan saat mengundi.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmDraw() {
    if (!activeDrawId) return;
    setBusy(true);
    try {
      const res = await apiFetch("/api/admin/draw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm", drawId: activeDrawId }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal mengonfirmasi Draw.", "error");
        setBusy(false);
        return;
      }

      setConfirmedDrawNumber(data.confirmed?.draw_number ?? null);
      setDrawPhase("confirmed");
      showToast(
        `Draw #${String(data.confirmed?.draw_number ?? "").padStart(
          3,
          "0"
        )} dikonfirmasi!`,
        "success"
      );
      await loadDrawState();
    } catch {
      showToast("Terjadi kesalahan saat konfirmasi.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleCancelSelection() {
    if (!activeDrawId) return;
    setBusy(true);
    try {
      const res = await apiFetch("/api/admin/draw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel", drawId: activeDrawId }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal membatalkan pilihan.", "error");
        setBusy(false);
        return;
      }

      setActiveDrawId(null);
      setCandidate(null);
      setConfirmedDrawNumber(null);
      setDrawPhase("idle");
      showToast(
        "Pilihan dibatalkan. Pesan tetap aman berstatus APPROVED.",
        "info"
      );
      await loadDrawState();
    } catch {
      showToast("Terjadi kesalahan saat membatalkan.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleMarkAsRead() {
    if (!candidate) return;
    setBusy(true);
    try {
      const res = await apiFetch("/api/admin/draw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_read", messageId: candidate.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal menandai READ.", "error");
        setBusy(false);
        return;
      }

      setIsMarkedRead(true);
      showToast("Pesan ditandai sudah dibacakan MC (READ).", "success");
      await loadDrawState();
    } catch {
      showToast("Terjadi kesalahan jaringan.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function handlePublishToVideotron() {
    if (!candidate) return;
    setBusy(true);
    try {
      const res = await apiFetch("/api/admin/presentation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "publish",
          messageId: candidate.id,
          drawNumber: confirmedDrawNumber,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(
          data.error || "Gagal mengirim pesan ke Videotron.",
          "error"
        );
        setBusy(false);
        return;
      }

      showToast("Pesan ditayangkan ke layar Videotron!", "success");
      window.open("/presentation", "_blank", "noopener,noreferrer");
    } catch {
      showToast("Gagal menayangkan ke Videotron.", "error");
    } finally {
      setBusy(false);
    }
  }

  function handleNextDraw() {
    setActiveDrawId(null);
    setCandidate(null);
    setConfirmedDrawNumber(null);
    setIsMarkedRead(false);
    setDrawPhase("idle");
  }

  const displaySender = candidate
    ? candidate.is_anonymous
      ? anonymousLabel
      : candidate.sender_name
    : "";

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Main Stage */}
      <div className="space-y-5 xl:col-span-8">
        <div className="glass-card relative overflow-hidden rounded-3xl p-6 sm:p-8">
          {/* Top Controls */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#D8CE73]/15 pb-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-[#D8CE73]/40 bg-[#24305D] px-3.5 py-2 text-center">
                <p className="text-[10px] uppercase tracking-wider text-[#D8CE73]">
                  Siap Diundi
                </p>
                <p className="font-display text-xl font-bold text-[#F5F1AD] tabular-nums">
                  {loadingState ? "..." : availableCount}
                </p>
              </div>
              <div className="text-xs text-[#D6E5E5]/75">
                <p className="font-semibold text-[#F5F1AD]">
                  Manual Random Draw
                </p>
                <p>Hanya mengambil pesan berstatus APPROVED</p>
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#7084D9]/35 bg-[#131a36]/75 px-3.5 py-1.5 text-xs text-[#D6E5E5]">
              <input
                type="checkbox"
                checked={enableAnimation}
                onChange={(e) => setEnableAnimation(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[#7084D9] bg-[#131a36]"
              />
              <span>Animasi Draw</span>
            </label>
          </div>

          {/* Draw Stage Body */}
          {drawPhase === "idle" && (
            <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#D8CE73]/30 bg-[#131a36]/55 p-8 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#D8CE73]/45 bg-[#24305D] text-[#F5F1AD] shadow-[0_0_28px_rgba(245,241,173,0.22)]">
                <Stars className="h-8 w-8" />
              </div>
              <h2 className="font-display text-2xl font-bold tracking-wider text-[#F5F1AD]">
                SIAP MENGUNDI PESAN
              </h2>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-[#D6E5E5]/75 sm:text-sm">
                Tekan tombol <strong>DRAW RANDOM</strong> untuk memilih satu
                pesan secara acak. Operator dapat meninjau isi pesan sebelum
                mengonfirmasi.
              </p>

              <button
                type="button"
                disabled={busy || availableCount === 0}
                onClick={handleDrawRandom}
                className="gold-glow-btn mt-7 inline-flex items-center gap-2.5 rounded-full px-8 py-4 text-sm font-bold uppercase tracking-[0.14em]"
              >
                {busy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Mengundi...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>DRAW RANDOM</span>
                  </>
                )}
              </button>
            </div>
          )}

          {drawPhase === "animating" && (
            <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-[#D8CE73]/40 bg-[#131a36]/75 p-8 text-center">
              <Wand2 className="mb-4 h-12 w-12 animate-bounce text-[#F5F1AD]" />
              <p className="font-display text-xl font-bold tracking-[0.2em] text-[#F5F1AD]">
                MEMILIH BINTANG PESAN...
              </p>
              <p className="mt-2 text-xs text-[#D6E5E5]/70">
                Mengunci satu pesan APPROVED secara atomik
              </p>
            </div>
          )}

          {(drawPhase === "reserved" || drawPhase === "confirmed") &&
            candidate && (
              <div className="space-y-6 animate-reveal">
                <div className="relative overflow-hidden rounded-3xl border border-[#D8CE73]/45 bg-gradient-to-br from-[#24305D] via-[#1b244b] to-[#131a36] p-6 shadow-[0_20px_50px_rgba(0,0,0,0.45)] sm:p-8">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display text-xs font-semibold tracking-[0.22em] text-[#D8CE73]">
                      NATAL UKK UNNES 2026
                    </span>
                    {confirmedDrawNumber ? (
                      <span className="rounded-full border border-emerald-400/45 bg-emerald-950/60 px-3 py-1 text-xs font-bold text-emerald-200">
                        CONFIRMED &bull; #
                        {String(confirmedDrawNumber).padStart(3, "0")}
                        {isMarkedRead ? " • READ" : ""}
                      </span>
                    ) : (
                      <span className="rounded-full border border-amber-400/45 bg-amber-950/60 px-3 py-1 text-xs font-semibold text-amber-200">
                        MENUNGGU KONFIRMASI OPERATOR
                      </span>
                    )}
                  </div>

                  <p className="text-xs uppercase tracking-[0.18em] text-[#7084D9]">
                    To Someone
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-bold text-[#F5F1AD] sm:text-3xl">
                    To: {candidate.recipient_name}
                  </h3>

                  <blockquote className="mt-5 rounded-2xl border border-[#7084D9]/25 bg-[#131a36]/55 p-5 text-base leading-relaxed text-[#D6E5E5] sm:text-lg">
                    &ldquo;{candidate.message}&rdquo;
                  </blockquote>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <p className="text-[#D8CE73]">
                      From:{" "}
                      <strong className="text-[#F5F1AD]">{displaySender}</strong>
                    </p>
                    {candidate.is_anonymous && (
                      <span className="text-xs text-[#D6E5E5]/60">
                        (Pengirim asli: {candidate.sender_name})
                      </span>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                {drawPhase === "reserved" && (
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleConfirmDraw}
                      className="gold-glow-btn inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-bold uppercase tracking-wider sm:text-sm"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>CONFIRM DRAW</span>
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleCancelSelection}
                      className="inline-flex items-center gap-2 rounded-full border border-rose-400/45 bg-rose-950/40 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-rose-200 hover:bg-rose-900/50 sm:text-sm"
                    >
                      <XCircle className="h-4 w-4" />
                      <span>CANCEL SELECTION</span>
                    </button>
                  </div>
                )}

                {drawPhase === "confirmed" && (
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    {!isMarkedRead && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleMarkAsRead}
                        className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-indigo-500"
                      >
                        <BookOpenCheck className="h-4 w-4" />
                        <span>MARK AS READ</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={handlePublishToVideotron}
                      className="inline-flex items-center gap-2 rounded-full border border-[#D8CE73]/50 bg-[#24305D] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#F5F1AD] hover:bg-[#4154A0]"
                    >
                      <MonitorPlay className="h-4 w-4" />
                      <span>VIEW PRESENTATION</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        router.push(`/admin/export?messageId=${candidate.id}`)
                      }
                      className="inline-flex items-center gap-2 rounded-full border border-[#7084D9]/45 bg-[#131a36]/80 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#D6E5E5] hover:border-[#D8CE73] hover:text-[#F5F1AD]"
                    >
                      <ImageDown className="h-4 w-4" />
                      <span>EXPORT JPG</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleNextDraw}
                      className="gold-glow-btn inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-wider"
                    >
                      <span>NEXT DRAW</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
        </div>
      </div>

      {/* Sidebar Recent Draws */}
      <aside className="glass-card rounded-3xl p-5 xl:col-span-4">
        <div className="mb-4 flex items-center justify-between border-b border-[#7084D9]/20 pb-3">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#F5F1AD]">
            Riwayat Terpilih Terbaru
          </h3>
          <span className="text-[11px] text-[#D6E5E5]/65">
            {recentDraws.length} terakhir
          </span>
        </div>

        {recentDraws.length === 0 ? (
          <p className="text-xs text-[#D6E5E5]/60">
            Belum ada pesan yang dikonfirmasi pada sesi undian.
          </p>
        ) : (
          <ul className="space-y-3">
            {recentDraws.map((item) => (
              <li
                key={item.id}
                className="rounded-2xl border border-[#7084D9]/20 bg-[#131a36]/65 p-3.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-[#F5F1AD]">
                    #{String(item.draw_number).padStart(3, "0")}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      item.read_at
                        ? "bg-indigo-950 text-indigo-200 border border-indigo-400/35"
                        : "bg-amber-950 text-amber-200 border border-amber-400/35"
                    }`}
                  >
                    {item.read_at ? "READ" : "DRAWN"}
                  </span>
                </div>
                <p className="mt-1.5 font-semibold text-[#D8CE73]">
                  To: {item.message?.recipient_name}
                </p>
                <p className="mt-1 line-clamp-2 text-[#D6E5E5]/80">
                  {item.message?.message}
                </p>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}

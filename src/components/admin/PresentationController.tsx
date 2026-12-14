"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  MonitorPlay,
  ExternalLink,
  Eye,
  PowerOff,
  Radio,
  Loader2,
  RefreshCw,
} from "lucide-react";
import type { MessageRecord, PresentationState } from "@/types/database";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch } from "@/lib/api";

interface DrawnCandidate {
  id: string;
  message_id: string;
  draw_number: number;
  drawn_at: string;
  read_at: string | null;
  message: MessageRecord;
}

export function PresentationController({
  anonymousLabel,
}: {
  anonymousLabel: string;
}) {
  const { showToast } = useToast();

  const [liveState, setLiveState] = useState<PresentationState | null>(null);
  const [candidates, setCandidates] = useState<DrawnCandidate[]>([]);
  const [operatorPreview, setOperatorPreview] = useState<DrawnCandidate | null>(
    null
  );
  const [showDrawNum, setShowDrawNum] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/api/admin/presentation");
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal memuat status presentasi.", "error");
        setLoading(false);
        return;
      }

      setLiveState(data.state ?? null);
      setCandidates(data.candidates ?? []);
      if (data.state?.show_draw_number !== undefined) {
        setShowDrawNum(Boolean(data.state.show_draw_number));
      }
      if (!operatorPreview && data.candidates?.length > 0) {
        setOperatorPreview(data.candidates[0]);
      }
    } catch {
      showToast("Gagal terhubung ke server.", "error");
    } finally {
      setLoading(false);
    }
  }, [operatorPreview, showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  async function handlePublish(item: DrawnCandidate) {
    setBusy(true);
    try {
      const res = await apiFetch("/api/admin/presentation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "publish",
          messageId: item.message_id,
          drawNumber: item.draw_number,
          showDrawNumber: showDrawNum,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal menayangkan ke videotron.", "error");
        return;
      }

      setLiveState(data.state);
      showToast(
        `Draw #${String(item.draw_number).padStart(
          3,
          "0"
        )} sedang tayang di Videotron!`,
        "success"
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleClearVideotron() {
    setBusy(true);
    try {
      const res = await apiFetch("/api/admin/presentation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear" }),
      });
      const data = await res.json();
      if (res.ok) {
        setLiveState(data.state);
        showToast("Videotron dikembalikan ke layar Standby.", "info");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Left: Operator Preview & Live Videotron Status */}
      <div className="space-y-5 xl:col-span-7">
        {/* Live Videotron Status */}
        <div className="glass-card rounded-3xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8CE73]/15 pb-4">
            <div className="flex items-center gap-2.5">
              <Radio
                className={`h-4 w-4 ${
                  liveState?.is_published
                    ? "animate-pulse text-emerald-400"
                    : "text-[#D6E5E5]/70"
                }`}
              />
              <div>
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#F5F1AD]">
                  Status Layar Videotron (2400 &times; 720)
                </h2>
                <p className="text-xs text-[#D6E5E5]/70">
                  {liveState?.is_published
                    ? `LIVE: Menayangkan Menfess #${String(
                        liveState.draw_number ?? ""
                      ).padStart(3, "0")} untuk ${liveState.recipient_name}`
                    : "STANDBY: Menampilkan layar pembuka Starry Night"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href="/presentation"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-11 rounded-xl border border-[#D8CE73]/45 bg-[#24305D] px-4 py-2 text-xs font-semibold text-[#F5F1AD] hover:bg-[#4154A0]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Buka /presentation</span>
              </a>

              {liveState?.is_published && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleClearVideotron}
                  className="inline-flex items-center gap-1.5 min-h-11 rounded-xl border border-rose-400/40 bg-rose-950/50 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-800/60"
                >
                  <PowerOff className="h-3.5 w-3.5" />
                  <span>Mode Standby</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#D6E5E5]/85">
              <input
                type="checkbox"
                checked={showDrawNum}
                onChange={(e) => setShowDrawNum(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[#7084D9] bg-[#131a36]"
              />
              <span>Tampilkan Nomor Draw di Videotron</span>
            </label>
          </div>
        </div>

        {/* Operator Local Preview (Does NOT push to videotron automatically!) */}
        <div className="glass-card rounded-3xl p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-[#F5F1AD]">
              <Eye className="h-4 w-4 text-[#D8CE73]" />
              <h3 className="font-display text-sm font-bold uppercase tracking-wider">
                Preview Layar Operator (Belum Tayang ke LED)
              </h3>
            </div>
          </div>

          {operatorPreview ? (
            <div className="space-y-4">
              {/* 10:3 Preview Aspect Box */}
              <div className="aspect-[10/3] w-full overflow-hidden rounded-2xl border border-[#D8CE73]/40 bg-gradient-to-br from-[#121936] via-[#24305D] to-[#161e42] p-5 flex flex-col justify-between text-center shadow-inner">
                <div className="flex items-center justify-between text-[10px] tracking-[0.2em] text-[#D8CE73]">
                  <span>NATAL UKK UNNES 2026</span>
                  {showDrawNum && (
                    <span>
                      #{String(operatorPreview.draw_number).padStart(3, "0")}
                    </span>
                  )}
                </div>

                <div className="my-auto px-4">
                  <p className="font-display text-sm font-bold text-[#F5F1AD] sm:text-base">
                    To: {operatorPreview.message?.recipient_name}
                  </p>
                  <p className="mt-1 line-clamp-3 text-xs text-[#D6E5E5] sm:text-sm">
                    &ldquo;{operatorPreview.message?.message}&rdquo;
                  </p>
                </div>

                <div className="text-[11px] font-semibold text-[#D8CE73]">
                  From:{" "}
                  {operatorPreview.message?.is_anonymous
                    ? anonymousLabel
                    : operatorPreview.message?.sender_name}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handlePublish(operatorPreview)}
                  className="gold-glow-btn inline-flex min-h-11 items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-wider"
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <MonitorPlay className="h-4 w-4" />
                  )}
                  <span>Tayangkan ke Videotron</span>
                </button>
              </div>
            </div>
          ) : (
            <p className="py-10 text-center text-xs text-[#D6E5E5]/70">
              Pilih pesan dari daftar sebelah kanan untuk preview di layar
              operator.
            </p>
          )}
        </div>
      </div>

      {/* Right: Drawn Messages Selector */}
      <aside className="glass-card rounded-3xl p-5 xl:col-span-5">
        <div className="mb-4 flex items-center justify-between border-b border-[#7084D9]/20 pb-3">
          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#F5F1AD]">
              Daftar Pesan Terundi
            </h3>
            <p className="text-[11px] text-[#D6E5E5]/65">
              Klik untuk preview di operator, lalu konfirmasi tayang
            </p>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="rounded-lg border border-[#7084D9]/35 bg-[#131a36] p-2 text-[#F5F1AD]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-[#D6E5E5]/65">
            <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-[#D8CE73]" />
            Memuat pesan terundi...
          </div>
        ) : candidates.length === 0 ? (
          <p className="py-12 text-center text-xs text-[#D6E5E5]/70">
            Belum ada pesan yang dikonfirmasi dari Random Draw.
          </p>
        ) : (
          <ul className="max-h-[540px] space-y-2.5 overflow-y-auto pr-1">
            {candidates.map((item) => {
              const selected = operatorPreview?.id === item.id;
              const isLive =
                liveState?.is_published &&
                liveState.active_message_id === item.message_id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setOperatorPreview(item)}
                    className={`w-full rounded-2xl border p-3.5 text-left transition ${
                      selected
                        ? "border-[#D8CE73] bg-[#24305D]/90"
                        : "border-[#7084D9]/20 bg-[#131a36]/60 hover:border-[#7084D9]/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold text-[#F5F1AD]">
                        #{String(item.draw_number).padStart(3, "0")} &bull; To:{" "}
                        {item.message?.recipient_name}
                      </span>
                      {isLive && (
                        <span className="rounded-full bg-emerald-600/80 px-2 py-0.5 text-[10px] font-bold text-white">
                          LIVE DI LED
                        </span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-[#D6E5E5]/80">
                      {item.message?.message}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </aside>
    </div>
  );
}

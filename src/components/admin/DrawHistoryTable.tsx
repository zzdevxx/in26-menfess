"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  BookOpenCheck,
  ImageDown,
  MonitorPlay,
  Loader2,
  RefreshCw,
} from "lucide-react";
import type { DrawHistoryRecord } from "@/types/database";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch } from "@/lib/api";

export function DrawHistoryTable({
  anonymousLabel,
}: {
  anonymousLabel: string;
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [history, setHistory] = useState<DrawHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [readStatus, setReadStatus] = useState<"all" | "read" | "unread">(
    "all"
  );
  const [date, setDate] = useState("");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ readStatus });
      if (date) qs.set("date", date);
      if (search.trim()) qs.set("search", search.trim());

      const res = await apiFetch(`/api/admin/history?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal memuat riwayat Draw.", "error");
        setLoading(false);
        return;
      }

      setHistory(data.history ?? []);
    } catch {
      showToast("Gagal terhubung ke server.", "error");
    } finally {
      setLoading(false);
    }
  }, [readStatus, date, search, showToast]);

  useEffect(() => {
    const t = setTimeout(loadHistory, 200);
    return () => clearTimeout(t);
  }, [loadHistory]);

  async function handleMarkRead(messageId: string) {
    setBusyId(messageId);
    try {
      const res = await apiFetch("/api/admin/draw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_read", messageId }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal menandai READ.", "error");
        return;
      }
      showToast("Status pembacaan diperbarui menjadi READ.", "success");
      await loadHistory();
    } finally {
      setBusyId(null);
    }
  }

  async function handlePresent(item: DrawHistoryRecord) {
    setBusyId(item.id);
    try {
      const res = await apiFetch("/api/admin/presentation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "publish",
          messageId: item.message_id,
          drawNumber: item.draw_number,
        }),
      });
      if (res.ok) {
        showToast(
          `Draw #${String(item.draw_number).padStart(
            3,
            "0"
          )} ditayangkan ke Videotron!`,
          "success"
        );
      } else {
        showToast("Gagal menayangkan pesan.", "error");
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-2xl p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7084D9]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nomor draw, pengirim, penerima, atau pesan..."
              className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/80 py-2.5 pl-10 pr-4 text-sm text-[#D6E5E5] placeholder:text-[#D6E5E5]/45 focus:border-[#D8CE73] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={readStatus}
              onChange={(e) =>
                setReadStatus(e.target.value as "all" | "read" | "unread")
              }
              className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/80 px-3 py-2.5 text-sm text-[#D6E5E5] focus:border-[#D8CE73] focus:outline-none"
            >
              <option value="all">Semua Status Pembacaan</option>
              <option value="read">Sudah Dibacakan (READ)</option>
              <option value="unread">Belum Dibacakan</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/80 px-3 py-2.5 text-xs text-[#D6E5E5] focus:border-[#D8CE73] focus:outline-none"
            />
          </div>

          <div className="flex justify-end md:col-span-1">
            <button
              type="button"
              onClick={loadHistory}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#7084D9]/35 bg-[#24305D]/70 text-[#F5F1AD]"
              title="Muat ulang"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      <div className="glass-card overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-xs sm:text-sm">
            <thead className="border-b border-[#D8CE73]/15 bg-[#121936]/80 text-[11px] uppercase tracking-wider text-[#D8CE73]">
              <tr>
                <th className="px-4 py-3.5">No. Draw</th>
                <th className="px-4 py-3.5">Pengirim</th>
                <th className="px-4 py-3.5">Penerima</th>
                <th className="px-4 py-3.5">Pesan</th>
                <th className="px-4 py-3.5">Waktu Draw</th>
                <th className="px-4 py-3.5">Status Baca</th>
                <th className="px-4 py-3.5">Operator</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7084D9]/15">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-[#D8CE73]" />
                    Memuat riwayat Draw...
                  </td>
                </tr>
              ) : history.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center text-[#D6E5E5]/60"
                  >
                    Belum ada riwayat pengundian yang tercatat.
                  </td>
                </tr>
              ) : (
                history.map((item) => {
                  const msg = item.message;
                  return (
                    <tr
                      key={item.id}
                      className="transition hover:bg-[#24305D]/35"
                    >
                      <td className="px-4 py-3.5 font-display font-bold text-[#F5F1AD]">
                        #{String(item.draw_number).padStart(3, "0")}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-[#D6E5E5]">
                          {msg?.is_anonymous
                            ? `${anonymousLabel} (${msg.sender_name})`
                            : msg?.sender_name}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#F5F1AD]">
                        {msg?.recipient_name}
                      </td>
                      <td className="max-w-xs px-4 py-3.5">
                        <p className="line-clamp-2 text-xs text-[#D6E5E5]/85">
                          {msg?.message}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#D6E5E5]/70">
                        {new Date(item.drawn_at).toLocaleString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="px-4 py-3.5">
                        {item.read_at ? (
                          <span className="inline-flex rounded-full border border-indigo-400/40 bg-indigo-950/60 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-200">
                            Sudah Dibacakan
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full border border-amber-400/40 bg-amber-950/60 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                            Belum Dibacakan
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#D6E5E5]/75">
                        {item.operator?.full_name ||
                          item.operator?.email ||
                          "-"}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {!item.read_at && (
                            <button
                              type="button"
                              disabled={busyId === item.message_id}
                              onClick={() => handleMarkRead(item.message_id)}
                              title="Tandai sudah dibacakan"
                              className="rounded-lg border border-indigo-400/40 bg-indigo-950/50 p-1.5 text-indigo-200 hover:bg-indigo-800/60"
                            >
                              <BookOpenCheck className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handlePresent(item)}
                            title="Tayangkan ke Videotron"
                            className="rounded-lg border border-[#D8CE73]/40 bg-[#24305D] p-1.5 text-[#F5F1AD] hover:bg-[#4154A0]"
                          >
                            <MonitorPlay className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              router.push(
                                `/admin/export?messageId=${item.message_id}`
                              )
                            }
                            title="Export JPG 2400x720"
                            className="rounded-lg border border-[#7084D9]/40 bg-[#131a36] p-1.5 text-[#D6E5E5] hover:border-[#D8CE73]"
                          >
                            <ImageDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

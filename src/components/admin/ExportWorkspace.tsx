"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ImageDown,
  FileText,
  FileSpreadsheet,
  Eye,
  Download,
  Loader2,
} from "lucide-react";
import type {
  AdminRole,
  ExportSenderMode,
  MessageRecord,
} from "@/types/database";
import { hasPermission } from "@/lib/permissions";
import { renderMenfessJpgClient } from "@/lib/export-jpg-client";
import { apiFetch } from "@/lib/api";
import { withBasePath } from "@/lib/site";
import { useToast } from "@/components/ui/ToastProvider";

export interface ExportableMessage extends MessageRecord {
  draw_number: number | null;
}

export function ExportWorkspace({
  role,
  messages,
  initialMessageId,
  exportPrefix,
  eventName,
  anonymousLabel,
}: {
  role: AdminRole;
  messages: ExportableMessage[];
  initialMessageId?: string;
  exportPrefix: string;
  eventName: string;
  anonymousLabel: string;
}) {
  const { showToast } = useToast();

  const [selectedId, setSelectedId] = useState<string>(
    initialMessageId && messages.some((m) => m.id === initialMessageId)
      ? initialMessageId
      : messages[0]?.id || ""
  );
  const [senderMode, setSenderMode] = useState<ExportSenderMode>("anonymous");
  const [previewNonce, setPreviewNonce] = useState(0);
  const [previewLoading, setPreviewLoading] = useState(false);

  const [reportFilter, setReportFilter] = useState<
    "ALL" | "APPROVED" | "DRAWN" | "READ"
  >("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const canPdf = hasPermission(role, "export_pdf");
  const canCsv = hasPermission(role, "export_csv");

  const selectedMessage = useMemo(
    () => messages.find((m) => m.id === selectedId) || null,
    [messages, selectedId]
  );

  // Sync sensible default senderMode when user picks a message
  function handleSelectMessage(nextId: string) {
    setSelectedId(nextId);
    const found = messages.find((m) => m.id === nextId);
    if (found) {
      setSenderMode(found.is_anonymous ? "anonymous" : "sender");
    }
    setPreviewLoading(true);
    setPreviewNonce((n) => n + 1);
  }

  const [previewUrl, setPreviewUrl] = useState("");
  const [downloadingJpg, setDownloadingJpg] = useState(false);

  async function renderSelectedJpg(): Promise<Blob | null> {
    if (!selectedMessage) return null;
    return renderMenfessJpgClient({
      eventName,
      drawNumber: selectedMessage.draw_number,
      recipientName: selectedMessage.recipient_name,
      senderName: selectedMessage.sender_name,
      isAnonymous: selectedMessage.is_anonymous,
      message: selectedMessage.message,
      senderMode,
      anonymousLabel,
    });
  }

  useEffect(() => {
    let cancelled = false;
    let objectUrl = "";
    if (!selectedMessage) {
      return;
    }
    renderSelectedJpg()
      .then((blob) => {
        if (cancelled || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setPreviewUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setPreviewUrl("");
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // Re-render when selection, sender mode, or manual refresh changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, senderMode, previewNonce]);

  async function handleDownloadJpg() {
    if (!selectedMessage || downloadingJpg) return;
    setDownloadingJpg(true);
    try {
      const blob = await renderSelectedJpg();
      if (!blob) throw new Error("render failed");
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = expectedFileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Mengunduh ${expectedFileName}...`, "success");
      void apiFetch("/api/admin/export/jpg", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messageId: selectedMessage.id,
          fileName: expectedFileName,
          senderMode,
        }),
      }).catch(() => undefined);
    } catch {
      showToast("Gagal merender gambar JPG. Coba lagi.", "error");
    } finally {
      setDownloadingJpg(false);
    }
  }

  const expectedFileName = selectedMessage
    ? `${exportPrefix}${
        selectedMessage.draw_number
          ? String(selectedMessage.draw_number).padStart(3, "0")
          : selectedMessage.id.slice(0, 6)
      }.jpg`
    : "menfess-001.jpg";

  function buildReportUrl(format: "pdf" | "csv") {
    const qs = new URLSearchParams({
      format,
      status: reportFilter,
    });
    if (dateFrom) qs.set("dateFrom", dateFrom);
    if (dateTo) qs.set("dateTo", dateTo);
    return withBasePath(`/api/admin/export/report?${qs.toString()}`);
  }

  return (
    <div className="space-y-8">
      {/* Section 1: Export JPG 2400 x 720 */}
      <section className="glass-card rounded-3xl p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#D8CE73]/15 pb-4">
          <div className="flex items-center gap-2.5">
            <ImageDown className="h-5 w-5 text-[#F5F1AD]" />
            <div>
              <h2 className="font-display text-base font-bold uppercase tracking-wider text-[#F5F1AD]">
                Export JPG Videotron (2400 &times; 720 px)
              </h2>
              <p className="text-xs text-[#D6E5E5]/70">
                Render gambar rasio 10:3 siap pakai secara offline untuk layar
                LED
              </p>
            </div>
          </div>
          {selectedMessage && (
            <span className="rounded-full border border-[#D8CE73]/40 bg-[#131a36] px-3 py-1 font-mono text-xs text-[#F5F1AD]">
              {expectedFileName}
            </span>
          )}
        </div>

        {messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#D6E5E5]/70">
            Belum ada pesan berstatus APPROVED, DRAWN, atau READ yang dapat
            diekspor.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#F5F1AD]">
                  Pilih Pesan Terkonfirmasi / Disetujui
                </label>
                <select
                  value={selectedId}
                  onChange={(e) => handleSelectMessage(e.target.value)}
                  className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/85 px-3.5 py-2.5 text-sm text-[#D6E5E5] focus:border-[#D8CE73] focus:outline-none"
                >
                  {messages.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.draw_number
                        ? `#${String(m.draw_number).padStart(3, "0")}, `
                        : `[${m.status}] `}
                      To: {m.recipient_name} (
                      {m.is_anonymous ? "Anonim" : m.sender_name})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#F5F1AD]">
                  Opsi Tampilan Pengirim
                </label>
                <div className="space-y-2">
                  {[
                    {
                      id: "sender" as const,
                      label: "Export dengan nama pengirim",
                      desc: selectedMessage
                        ? `Menampilkan "From: ${selectedMessage.sender_name}"`
                        : "",
                    },
                    {
                      id: "anonymous" as const,
                      label: "Export anonim",
                      desc: 'Menampilkan "From: Anonymous"',
                    },
                    {
                      id: "hidden" as const,
                      label: "Export tanpa identitas pengirim",
                      desc: "Menghilangkan baris pengirim di gambar",
                    },
                  ].map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs transition ${
                        senderMode === opt.id
                          ? "border-[#D8CE73] bg-[#24305D]/80"
                          : "border-[#7084D9]/25 bg-[#131a36]/60"
                      }`}
                    >
                      <input
                        type="radio"
                        name="senderMode"
                        checked={senderMode === opt.id}
                        onChange={() => {
                          setSenderMode(opt.id);
                          setPreviewLoading(true);
                          setPreviewNonce((n) => n + 1);
                        }}
                        className="mt-0.5 text-[#D8CE73]"
                      />
                      <div>
                        <p className="font-semibold text-[#F5F1AD]">
                          {opt.label}
                        </p>
                        <p className="text-[#D6E5E5]/65">{opt.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewLoading(true);
                    setPreviewNonce((n) => n + 1);
                  }}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#7084D9]/45 bg-[#1b244b] px-4 py-2.5 text-xs font-semibold text-[#D6E5E5] hover:border-[#D8CE73]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Refresh Preview</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadJpg}
                  disabled={downloadingJpg || !selectedMessage}
                  className="gold-glow-btn inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-wider disabled:opacity-60"
                >
                  {downloadingJpg ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  <span>EXPORT JPG</span>
                </button>
              </div>
            </div>

            {/* Live Rendered 2400x720 Preview */}
            <div className="space-y-2 lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#D8CE73]">
                Preview Hasil Render Browser (2400 &times; 720 px)
              </p>
              <div className="relative aspect-[10/3] w-full overflow-hidden rounded-2xl border border-[#D8CE73]/40 bg-[#121936]">
                {previewLoading && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#121936]/75">
                    <Loader2 className="h-6 w-6 animate-spin text-[#F5F1AD]" />
                  </div>
                )}
                {previewUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={previewUrl}
                    alt="Preview JPG 2400x720"
                    className="h-full w-full object-contain"
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Export PDF & CSV Reports */}
      {(canPdf || canCsv) && (
        <section className="glass-card rounded-3xl p-6">
          <div className="mb-5 flex items-center gap-2.5 border-b border-[#D8CE73]/15 pb-4">
            <FileText className="h-5 w-5 text-[#F5F1AD]" />
            <div>
              <h2 className="font-display text-base font-bold uppercase tracking-wider text-[#F5F1AD]">
                Export Laporan PDF &amp; Backup CSV
              </h2>
              <p className="text-xs text-[#D6E5E5]/70">
                Dokumen laporan resmi Natal UKK UNNES 2026 &amp; cadangan data
                terpisah
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#F5F1AD]">
                Kategori Pesan
              </label>
              <select
                value={reportFilter}
                onChange={(e) =>
                  setReportFilter(
                    e.target.value as "ALL" | "APPROVED" | "DRAWN" | "READ"
                  )
                }
                className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/85 px-3.5 py-2.5 text-sm text-[#D6E5E5]"
              >
                <option value="ALL">Semua Pesan</option>
                <option value="APPROVED">Approved Saja</option>
                <option value="DRAWN">Drawn Saja</option>
                <option value="READ">Read (Sudah Dibacakan)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#F5F1AD]">
                Dari Tanggal
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/85 px-3.5 py-2.5 text-sm text-[#D6E5E5]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#F5F1AD]">
                Sampai Tanggal
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/85 px-3.5 py-2.5 text-sm text-[#D6E5E5]"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {canPdf && (
              <a
                href={buildReportUrl("pdf")}
                className="gold-glow-btn inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-bold uppercase tracking-wider"
              >
                <FileText className="h-4 w-4" />
                <span>Download Laporan PDF</span>
              </a>
            )}
            {canCsv && (
              <a
                href={buildReportUrl("csv")}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#D8CE73]/45 bg-[#24305D] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#F5F1AD] hover:bg-[#4154A0]"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>Download Backup CSV</span>
              </a>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

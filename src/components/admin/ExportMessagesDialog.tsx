"use client";

import { useEffect, useState } from "react";
import {
  Download,
  FileArchive,
  Loader2,
  RefreshCw,
  X,
} from "lucide-react";
import type { MessageRecord } from "@/types/database";
import { renderMenfessJpgClient } from "@/lib/export-jpg-client";

interface ExportItem {
  id: string;
  name: string;
  recipient: string;
  blob: Blob;
  url: string;
}

export function ExportMessagesDialog({
  messages,
  eventName,
  exportPrefix,
  onClose,
}: {
  messages: MessageRecord[];
  eventName: string;
  exportPrefix: string;
  onClose: () => void;
}) {
  const [items, setItems] = useState<ExportItem[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [progress, setProgress] = useState(0);
  const [zipping, setZipping] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    const objectUrls: string[] = [];

    async function renderAll() {
      try {
        const rendered: ExportItem[] = [];
        for (let index = 0; index < messages.length; index += 1) {
          const message = messages[index];
          const blob = await renderMenfessJpgClient({
            eventName,
            drawNumber: null,
            recipientName: message.recipient_name,
            senderName: message.sender_name,
            isAnonymous: false,
            senderMode: "sender",
            message: message.message,
          });
          if (cancelled) return;
          const url = URL.createObjectURL(blob);
          objectUrls.push(url);
          rendered.push({
            id: message.id,
            name: `${exportPrefix}${String(index + 1).padStart(2, "0")}.jpg`,
            recipient: message.recipient_name,
            blob,
            url,
          });
          setItems([...rendered]);
          setProgress(index + 1);
        }
        if (!cancelled) setState("ready");
      } catch {
        if (!cancelled) setState("error");
      }
    }

    void renderAll();
    return () => {
      cancelled = true;
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [messages, eventName, exportPrefix]);

  function downloadItem(item: ExportItem) {
    const link = document.createElement("a");
    link.href = item.url;
    link.download = item.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  async function downloadZip() {
    if (items.length === 0) return;
    setZipping(true);
    try {
      const { zipSync } = await import("fflate");
      const files: Record<string, Uint8Array> = {};
      for (const item of items) {
        files[item.name] = new Uint8Array(await item.blob.arrayBuffer());
      }
      const zipped = zipSync(files, { level: 6 });
      const blob = new Blob([zipped.buffer as ArrayBuffer], {
        type: "application/zip",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `menfess-videotron-${items.length}.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setZipping(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-dialog-title"
        onClick={(event) => event.stopPropagation()}
        className="glass-card max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#7084da]/25 pb-4">
          <div>
            <h2
              id="export-dialog-title"
              className="font-display text-lg font-bold text-[#F5F1AD]"
            >
              Export ke Videotron
            </h2>
            <p className="mt-1 text-xs text-[#D6E5E5]/70">
              {messages.length} pesan, masing-masing 2400 × 720 px, siap
              dimasukkan ke Resolume.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            autoFocus
            aria-label="Tutup dialog export"
            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#7084da]/40 text-[#D6E5E5] hover:border-[#D8CE73] hover:text-[#F5F1AD]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {state === "loading" && (
          <div className="py-10 text-center" aria-live="polite">
            <Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin text-[#D8CE73]" />
            <p className="text-sm text-[#D6E5E5]/85">
              Merender gambar {progress} dari {messages.length}...
            </p>
            <div className="mx-auto mt-4 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-[#161d39]">
              <div
                className="h-full rounded-full bg-[#D8CE73] transition-[width]"
                style={{
                  width: `${
                    messages.length ? (progress / messages.length) * 100 : 0
                  }%`,
                }}
              />
            </div>
          </div>
        )}

        {state === "error" && (
          <div
            role="alert"
            className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/45 bg-amber-950/40 px-4 py-3 text-sm text-amber-100"
          >
            <span>Gambar gagal dirender di browser ini.</span>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-amber-300/50 px-4 py-2 text-xs font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Muat ulang
            </button>
          </div>
        )}

        {state === "ready" && (
          <>
            <ul className="mt-5 space-y-4">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-[#7084da]/25 bg-[#161d39]/60"
                >
                  <div className="aspect-[10/3] w-full bg-[#121936]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt={`Preview pesan untuk ${item.recipient}`}
                      width={2400}
                      height={720}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
                    <span className="font-mono text-[11px] text-[#D6E5E5]/70">
                      {item.name} · Untuk {item.recipient}
                    </span>
                    <button
                      type="button"
                      onClick={() => downloadItem(item)}
                      className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-[#D8CE73]/40 bg-[#24305D] px-3.5 py-2 text-xs font-semibold text-[#F5F1AD] hover:bg-[#4154A0]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Unduh JPG
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#7084da]/25 pt-4">
              <p className="text-[11px] text-[#D6E5E5]/60">
                Nama file berurutan agar mudah disusun di Resolume. Gunakan
                Chrome atau Edge saat mengekspor.
              </p>
              <button
                type="button"
                onClick={downloadZip}
                disabled={zipping}
                className="gold-glow-btn inline-flex min-h-12 items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold uppercase tracking-wider disabled:opacity-60"
              >
                {zipping ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileArchive className="h-4 w-4" />
                )}
                <span>Unduh semua (ZIP)</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

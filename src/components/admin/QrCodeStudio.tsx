"use client";

import React, { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Download, AlertTriangle, Printer, Copy, Check } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";

export function QrCodeStudio({
  configuredSiteUrl,
  eventName,
}: {
  configuredSiteUrl: string;
  eventName: string;
}) {
  const { showToast } = useToast();
  const [domainUrl, setDomainUrl] = useState(
    configuredSiteUrl.replace(/\/+$/, "")
  );
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const targetUrl = `${domainUrl.replace(/\/+$/, "")}/send`;
  const isLocalhost =
    /localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(targetUrl) ||
    !targetUrl.startsWith("https://");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(targetUrl, {
      width: 1024,
      margin: 2,
      errorCorrectionLevel: "H",
      color: {
        dark: "#131a36",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [targetUrl]);

  async function handleCopyUrl() {
    await navigator.clipboard.writeText(targetUrl);
    setCopied(true);
    showToast("URL Menfess disalin ke clipboard.", "success");
    setTimeout(() => setCopied(false), 2000);
  }

  async function downloadRawQrPng(size: number) {
    const dataUrl = await QRCode.toDataURL(targetUrl, {
      width: size,
      margin: 3,
      errorCorrectionLevel: "H",
      color: {
        dark: "#131a36",
        light: "#FFFFFF",
      },
    });
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `qr-menfess-${size}px.png`;
    link.click();
    showToast(`QR Code ${size}×${size}px diunduh.`, "success");
  }

  async function downloadPrintablePosterPng() {
    const canvas = canvasRef.current || document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 2200;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Starry Night background gradient
    const grad = ctx.createLinearGradient(0, 0, 1600, 2200);
    grad.addColorStop(0, "#121936");
    grad.addColorStop(0.5, "#24305D");
    grad.addColorStop(1, "#161e42");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1600, 2200);

    // Gold border
    ctx.strokeStyle = "rgba(216, 206, 115, 0.55)";
    ctx.lineWidth = 6;
    ctx.strokeRect(56, 56, 1488, 2088);

    // Header text
    ctx.fillStyle = "#D8CE73";
    ctx.font = "bold 40px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(eventName, 800, 190);

    ctx.fillStyle = "#F5F1AD";
    ctx.font = "bold 76px Georgia, serif";
    ctx.fillText("SHARE YOUR MESSAGE", 800, 300);

    ctx.fillStyle = "#D6E5E5";
    ctx.font = "italic 34px Georgia, serif";
    ctx.fillText('"A little message can bring a lot of joy."', 800, 370);

    // White high-contrast QR container
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(270, 470, 1060, 1060, 44);
    ctx.fill();

    // Draw high-res QR inside white container
    const qrCanvas = document.createElement("canvas");
    await QRCode.toCanvas(qrCanvas, targetUrl, {
      width: 960,
      margin: 2,
      errorCorrectionLevel: "H",
      color: {
        dark: "#131a36",
        light: "#FFFFFF",
      },
    });
    ctx.drawImage(qrCanvas, 320, 520, 960, 960);

    // Instructions
    ctx.fillStyle = "#F5F1AD";
    ctx.font = "bold 36px sans-serif";
    ctx.fillText(
      "Scan QR Code untuk mengirim pesan Menfess.",
      800,
      1690
    );
    ctx.fillStyle = "#D6E5E5";
    ctx.font = "32px sans-serif";
    ctx.fillText(
      "Kamu dapat mengisinya sekarang atau selama acara berlangsung.",
      800,
      1755
    );

    ctx.fillStyle = "#D8CE73";
    ctx.font = "28px monospace";
    ctx.fillText(targetUrl, 800, 1920);

    const posterUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = posterUrl;
    link.download = "poster-qr-menfess-natal-ukk-unnes-2026.png";
    link.click();
    showToast("Poster Cetak QR Code (1600×2200px) berhasil diunduh!", "success");
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-6">
        <div className="glass-card rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold uppercase tracking-wider text-[#F5F1AD]">
            Konfigurasi URL QR Code
          </h2>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#D8CE73]">
              Domain Production Website
            </label>
            <input
              type="url"
              value={domainUrl}
              onChange={(e) => setDomainUrl(e.target.value)}
              placeholder="https://menfessukk2026.com"
              className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/85 px-4 py-3 text-sm text-[#D6E5E5] focus:border-[#D8CE73] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#7084D9]/25 bg-[#131a36]/75 px-3.5 py-2.5">
            <code className="truncate text-xs text-[#F5F1AD]">{targetUrl}</code>
            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#24305D] px-2.5 py-1 text-xs font-semibold text-[#D6E5E5] hover:text-[#F5F1AD]"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>Salin</span>
            </button>
          </div>

          {isLocalhost && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/45 bg-amber-950/45 p-3.5 text-xs text-amber-100">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
              <span>
                Peringatan: URL saat ini bukan HTTPS production (atau masih
                localhost). Pastikan menggunakan domain HTTPS production sebelum
                mencetak QR Code untuk acara!
              </span>
            </div>
          )}

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={downloadPrintablePosterPng}
              className="gold-glow-btn inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-xs font-bold uppercase tracking-wider"
            >
              <Printer className="h-4 w-4" />
              <span>Download Poster Cetak PNG (1600 &times; 2200)</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => downloadRawQrPng(1024)}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#D8CE73]/40 bg-[#24305D] px-4 py-2.5 text-xs font-semibold text-[#F5F1AD] hover:bg-[#4154A0]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>QR PNG 1024px</span>
              </button>
              <button
                type="button"
                onClick={() => downloadRawQrPng(2048)}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#D8CE73]/40 bg-[#24305D] px-4 py-2.5 text-xs font-semibold text-[#F5F1AD] hover:bg-[#4154A0]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>QR PNG 2048px</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Preview Card */}
      <div className="lg:col-span-6">
        <div className="glass-card flex flex-col items-center rounded-3xl p-7 text-center">
          <p className="font-display text-xs tracking-[0.25em] text-[#D8CE73]">
            {eventName}
          </p>
          <h3 className="mt-2 font-display text-2xl font-bold text-[#F5F1AD]">
            SHARE YOUR MESSAGE
          </h3>

          <div className="my-6 rounded-3xl bg-white p-5 shadow-[0_0_36px_rgba(245,241,173,0.22)]">
            {qrDataUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={qrDataUrl}
                alt="QR Code Menfess Natal UKK UNNES 2026"
                className="h-60 w-60 sm:h-64 sm:w-64"
              />
            ) : (
              <div className="h-64 w-64 animate-pulse rounded-xl bg-slate-200" />
            )}
          </div>

          <p className="max-w-md text-xs leading-relaxed text-[#D6E5E5] sm:text-sm">
            Scan QR Code untuk mengirim pesan Menfess. Kamu dapat mengisinya
            sekarang atau selama acara berlangsung.
          </p>
          <canvas ref={canvasRef} className="hidden" />
        </div>
      </div>
    </div>
  );
}

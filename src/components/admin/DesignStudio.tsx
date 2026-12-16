"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { AlertTriangle, Download, ImageDown, Loader2, RefreshCw } from "lucide-react";
import { withBasePath } from "@/lib/site";
import { useToast } from "@/components/ui/ToastProvider";

const P = {
  deep: "#17181A",
  cream: "#F5F5F6",
  gold: "#C9CACF",
};

const PAMPHLET = { width: 1080, height: 1920 };
const VIDEOTRON = { width: 2400, height: 720 };

function normalizeTarget(value: string): string {
  const trimmed = value.trim().replace(/\/+$/, "").replace(/\/send$/, "");
  return trimmed || "https://ukkunnes.my.id/menfess";
}

function download(dataUrl: string, filename: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function DesignStudio({ siteUrl }: { siteUrl: string }) {
  const { showToast } = useToast();
  const [targetUrl, setTargetUrl] = useState(() => normalizeTarget(siteUrl));
  const [qrUrl, setQrUrl] = useState("");
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [nonce, setNonce] = useState(0);

  const normalizedTarget = useMemo(() => normalizeTarget(targetUrl), [targetUrl]);
  const pamphletUrl = withBasePath("/design/qr-pamflet.png");
  const videotronUrl = withBasePath("/design/qr-videotron.png");

  useEffect(() => {
    let cancelled = false;

    const timer = window.setTimeout(async () => {
      setState("loading");
      try {
        const qrDataUrl = await QRCode.toDataURL(normalizedTarget, {
          width: 1400,
          margin: 2,
          errorCorrectionLevel: "H",
          color: { dark: P.deep, light: P.cream },
        });
        if (cancelled) return;
        setQrUrl(qrDataUrl);
        setState("ready");
      } catch {
        if (!cancelled) setState("error");
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [normalizedTarget, nonce]);

  const downloadQr = useCallback(async () => {
    const dataUrl = await QRCode.toDataURL(normalizedTarget, {
      width: 1024,
      margin: 3,
      errorCorrectionLevel: "H",
      color: { dark: P.deep, light: P.cream },
    });
    download(dataUrl, "qr-menfess-1024.png");
    showToast("QR PNG 1024 diunduh.", "success");
  }, [normalizedTarget, showToast]);

  const downloadPamphlet = useCallback(() => {
    download(pamphletUrl, "pamflet-menfess-1080x1920.png");
    showToast("Pamflet 1080 × 1920 diunduh.", "success");
  }, [pamphletUrl, showToast]);

  const downloadVideotron = useCallback(() => {
    download(videotronUrl, "videotron-menfess-2400x720.png");
    showToast("Videotron 2400 × 720 diunduh.", "success");
  }, [videotronUrl, showToast]);

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <section className="glass-card space-y-6 rounded-3xl p-6 xl:col-span-5">
        <div>
          <h2 className="font-display text-base font-bold uppercase tracking-wider text-[#F5F5F6]">
            Desain Pamflet, Videotron, dan QR
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#E7E7E9]/70">
            Poster pamflet dan videotron memakai desain final yang sudah
            disiapkan. Kolom alamat di bawah mengatur QR PNG 1024 dan preview QR
            utama.
          </p>
        </div>

        <div>
          <label
            htmlFor="design-url"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#C9CACF]"
          >
            Alamat form untuk QR 1024
          </label>
          <input
            id="design-url"
            type="url"
            value={targetUrl}
            onChange={(event) => setTargetUrl(event.target.value)}
            className="min-h-14 w-full rounded-xl border border-[#85878E]/35 bg-[#17181A]/85 px-4 py-4 text-base text-[#E7E7E9] focus:border-[#C9CACF] focus:outline-none"
          />
          <p className="mt-1.5 break-all text-[11px] text-[#E7E7E9]/60">
            QR berisi: {normalizedTarget}
          </p>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={downloadPamphlet}
            className="gold-glow-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            <span>Pamflet PNG</span>
          </button>
          <button
            type="button"
            onClick={downloadVideotron}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#C9CACF]/45 bg-[#26272B] px-4 py-2.5 text-sm font-semibold text-[#F5F5F6] hover:bg-[#33343A] disabled:opacity-60"
          >
            <ImageDown className="h-4 w-4" />
            <span>Videotron PNG</span>
          </button>
          <button
            type="button"
            onClick={downloadQr}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#85878E]/40 px-4 py-2.5 text-xs font-semibold text-[#E7E7E9] hover:border-[#C9CACF] sm:col-span-2"
          >
            <Download className="h-4 w-4" />
            <span>QR PNG 1024</span>
          </button>
        </div>

        <p className="text-[11px] leading-relaxed text-[#E7E7E9]/60">
          Pamflet 1080 × 1920 px untuk dicetak, videotron 2400 × 720 px untuk
          Resolume. QR PNG memakai koreksi error level H agar tetap terbaca saat
          dicetak kecil.
        </p>
      </section>

      <section className="space-y-6 xl:col-span-7">
        {state === "error" && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/45 bg-amber-950/40 px-4 py-3 text-sm text-amber-100"
          >
            <span className="inline-flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Preview QR gagal dirender.
            </span>
            <button
              type="button"
              onClick={() => setNonce((value) => value + 1)}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-amber-300/50 px-4 py-2 text-xs font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Coba lagi
            </button>
          </div>
        )}

        <figure className="glass-card rounded-3xl p-4 sm:p-5">
          <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-sm font-bold uppercase tracking-wider text-[#F5F5F6]">
              Pamflet cetak
            </span>
            <span className="font-mono text-[11px] text-[#C9CACF]">
              1080 × 1920 px
            </span>
          </figcaption>
          <div className="mx-auto w-full max-w-[300px] overflow-hidden rounded-xl border border-[#C9CACF]/30 bg-[#101113]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pamphletUrl}
              alt="Pamflet QR Menfess Natal UKK UNNES 2026"
              width={PAMPHLET.width}
              height={PAMPHLET.height}
              className="h-auto w-full"
            />
          </div>
        </figure>

        <figure className="glass-card rounded-3xl p-4 sm:p-5">
          <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-sm font-bold uppercase tracking-wider text-[#F5F5F6]">
              Videotron
            </span>
            <span className="font-mono text-[11px] text-[#C9CACF]">
              2400 × 720 px
            </span>
          </figcaption>
          <div className="aspect-[10/3] w-full overflow-hidden rounded-xl border border-[#C9CACF]/30 bg-[#101113]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={videotronUrl}
              alt="Videotron QR Menfess Natal UKK UNNES 2026"
              width={VIDEOTRON.width}
              height={VIDEOTRON.height}
              className="h-full w-full object-cover"
            />
          </div>
        </figure>

        <figure className="glass-card flex flex-wrap items-center gap-5 rounded-3xl p-5">
          <div className="w-28 shrink-0 overflow-hidden rounded-xl bg-white p-2">
            {qrUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={qrUrl}
                alt="Preview QR menuju form Menfess"
                width={1024}
                height={1024}
                className="h-auto w-full"
              />
            ) : (
              <div className="flex aspect-square w-full items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-[#85878E]" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-bold uppercase tracking-wider text-[#F5F5F6]">
              QR utama
            </p>
            <p className="mt-1 break-all text-[11px] leading-relaxed text-[#E7E7E9]/70">
              {normalizedTarget}
            </p>
          </div>
        </figure>
      </section>
    </div>
  );
}

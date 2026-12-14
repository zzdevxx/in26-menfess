"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { AlertTriangle, Download, ImageDown, Loader2, RefreshCw } from "lucide-react";
import { withBasePath } from "@/lib/site";
import { useToast } from "@/components/ui/ToastProvider";

const P = {
  deep: "#161d39",
  navy: "#24315e",
  royal: "#4154a0",
  peri: "#7084da",
  ice: "#d6e6e6",
  gold: "#d8cf74",
  star: "#f6f1ad",
  white: "#ffffff",
};

type SessionKey = "entrance" | "opening" | "session";

const SESSIONS: Record<
  SessionKey,
  { label: string; chip: string; line: string }
> = {
  entrance: {
    label: "Sesi 1 · Pintu masuk",
    chip: "SESI 1 · PENYAMBUTAN",
    line: "Selamat datang di Natal UKK UNNES 2026. Scan, tulis pesanmu, lalu masuk.",
  },
  opening: {
    label: "Sesi 2 · Awal acara",
    chip: "SESI 2 · AWAL ACARA",
    line: "Acara segera dimulai. Masih ada waktu mengirim pesan sebelum sesi menfess.",
  },
  session: {
    label: "Sesi 3 · Sesi menfess",
    chip: "SESI 3 · SESI MENFESS",
    line: "Sesi menfess berlangsung. Scan dan kirim pesanmu sebelum waktunya habis.",
  },
};

const PAMPHLET = { width: 1080, height: 1920 };
const VIDEOTRON = { width: 2400, height: 720 };

function normalizeTarget(value: string): string {
  const trimmed = value.trim().replace(/\/+$/, "").replace(/\/send$/, "");
  return trimmed || "https://ukkunnes.my.id/menfess";
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string
) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, color);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function stars(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  count: number,
  seed: number
) {
  let state = seed;
  const random = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  for (let i = 0; i < count; i += 1) {
    const x = random() * width;
    const y = random() * height;
    const radius = random() * 2.2 + 0.5;
    ctx.globalAlpha = random() * 0.55 + 0.12;
    ctx.fillStyle = random() > 0.72 ? P.star : P.ice;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

let logoPromise: Promise<HTMLImageElement> | null = null;

function loadLogo(): Promise<HTMLImageElement> {
  if (!logoPromise) {
    logoPromise = new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Logo UKK gagal dimuat."));
      image.src = withBasePath("/ukk-logo.png");
    });
  }
  return logoPromise;
}

function drawLogo(
  ctx: CanvasRenderingContext2D,
  logo: HTMLImageElement,
  x: number,
  y: number,
  size: number
) {
  ctx.fillStyle = P.ice;
  roundedRect(ctx, x, y, size, size, size * 0.18);
  ctx.fill();
  const pad = size * 0.12;
  ctx.drawImage(logo, x + pad, y + pad, size - pad * 2, size - pad * 2);
}

function drawQr(
  ctx: CanvasRenderingContext2D,
  qr: HTMLImageElement,
  x: number,
  y: number,
  size: number
) {
  ctx.fillStyle = P.white;
  ctx.drawImage(qr, x, y, size, size);
}

function displayFont(): string {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue("--font-cinzel")
      .trim() || "Georgia"
  );
}

function bodyFont(): string {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue("--font-plus-jakarta")
      .trim() || "system-ui"
  );
}

function urlLabel(target: string): string {
  return target.replace(/^https?:\/\//, "");
}

async function drawPamphlet(
  canvas: HTMLCanvasElement,
  options: {
    logo: HTMLImageElement;
    qr: HTMLImageElement;
    session: SessionKey;
    target: string;
  }
) {
  const { width, height } = PAMPHLET;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia.");

  const display = displayFont();
  const sans = bodyFont();
  const session = SESSIONS[options.session];

  const background = ctx.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, P.deep);
  background.addColorStop(0.55, P.navy);
  background.addColorStop(1, P.deep);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  glow(ctx, width / 2, 180, 520, "rgba(112,132,218,0.32)");
  glow(ctx, width - 80, 1560, 420, "rgba(216,207,116,0.12)");
  stars(ctx, width, height, 90, 11);

  ctx.strokeStyle = "rgba(216,207,116,0.42)";
  ctx.lineWidth = 3;
  roundedRect(ctx, 32, 32, width - 64, height - 64, 36);
  ctx.stroke();

  drawLogo(ctx, options.logo, 72, 64, 92);

  ctx.textAlign = "left";
  ctx.fillStyle = P.star;
  ctx.font = `700 34px ${display}`;
  ctx.fillText("UKK UNNES", 188, 112);

  ctx.fillStyle = P.gold;
  ctx.font = `600 21px ${sans}`;
  ctx.fillText("NATAL 2026 · UNIVERSITAS NEGERI SEMARANG", 188, 146);

  ctx.font = `700 21px ${sans}`;
  const chipWidth = ctx.measureText(session.chip).width + 48;
  ctx.fillStyle = "rgba(216,207,116,0.12)";
  roundedRect(ctx, 72, 206, chipWidth, 46, 23);
  ctx.fill();
  ctx.strokeStyle = "rgba(216,207,116,0.42)";
  ctx.lineWidth = 1.5;
  roundedRect(ctx, 72, 206, chipWidth, 46, 23);
  ctx.stroke();
  ctx.fillStyle = P.gold;
  ctx.fillText(session.chip, 96, 236);

  ctx.font = `700 104px ${display}`;
  ctx.fillStyle = P.star;
  ctx.fillText("KIRIM", 72, 372);
  ctx.fillStyle = P.gold;
  ctx.fillText("MENFESS", 72, 482);

  ctx.font = `400 33px ${sans}`;
  ctx.fillStyle = "rgba(214,230,230,0.88)";
  wrapLines(ctx, session.line, 900).forEach((line, index) => {
    ctx.fillText(line, 72, 566 + index * 46);
  });

  ctx.textAlign = "center";
  ctx.fillStyle = P.gold;
  ctx.font = `700 27px ${sans}`;
  ctx.fillText("SCAN QR INI", width / 2, 742);

  ctx.fillStyle = P.white;
  roundedRect(ctx, 170, 790, 740, 760, 40);
  ctx.fill();
  drawQr(ctx, options.qr, 220, 840, 640);

  ctx.fillStyle = P.star;
  ctx.font = `600 30px ${sans}`;
  ctx.fillText(urlLabel(options.target), width / 2, 1622);

  ctx.fillStyle = "rgba(214,230,230,0.72)";
  ctx.font = `400 25px ${sans}`;
  ctx.fillText("Isi: dari siapa, untuk siapa, pesanmu.", width / 2, 1676);

  ctx.fillStyle = P.gold;
  ctx.font = `700 24px ${display}`;
  ctx.fillText("NATAL UKK UNNES 2026", width / 2, 1806);

  ctx.fillStyle = "rgba(214,230,230,0.58)";
  ctx.font = `400 21px ${sans}`;
  ctx.fillText("Unit Kerohanian Kristen · Universitas Negeri Semarang", width / 2, 1842);
}

async function drawVideotron(
  canvas: HTMLCanvasElement,
  options: {
    logo: HTMLImageElement;
    qr: HTMLImageElement;
    session: SessionKey;
    target: string;
  }
) {
  const { width, height } = VIDEOTRON;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia.");

  const display = displayFont();
  const sans = bodyFont();
  const session = SESSIONS[options.session];

  const background = ctx.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, P.deep);
  background.addColorStop(0.5, P.navy);
  background.addColorStop(1, P.deep);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  glow(ctx, 420, 120, 620, "rgba(112,132,218,0.28)");
  glow(ctx, 1960, 620, 420, "rgba(216,207,116,0.12)");
  stars(ctx, width, height, 130, 23);

  ctx.strokeStyle = "rgba(216,207,116,0.34)";
  ctx.lineWidth = 2.5;
  roundedRect(ctx, 24, 24, width - 48, height - 48, 28);
  ctx.stroke();

  drawLogo(ctx, options.logo, 80, 56, 88);

  ctx.textAlign = "left";
  ctx.fillStyle = P.star;
  ctx.font = `700 34px ${display}`;
  ctx.fillText("UKK UNNES", 194, 102);

  ctx.fillStyle = P.gold;
  ctx.font = `600 20px ${sans}`;
  ctx.fillText("NATAL 2026 · MENFESS", 194, 132);

  ctx.font = `700 20px ${sans}`;
  const chipWidth = ctx.measureText(session.chip).width + 44;
  ctx.fillStyle = "rgba(216,207,116,0.12)";
  roundedRect(ctx, 80, 178, chipWidth, 42, 21);
  ctx.fill();
  ctx.strokeStyle = "rgba(216,207,116,0.42)";
  ctx.lineWidth = 1.5;
  roundedRect(ctx, 80, 178, chipWidth, 42, 21);
  ctx.stroke();
  ctx.fillStyle = P.gold;
  ctx.fillText(session.chip, 102, 206);

  ctx.font = `700 128px ${display}`;
  ctx.fillStyle = P.star;
  ctx.fillText("KIRIM", 80, 350);
  const kirimWidth = ctx.measureText("KIRIM ").width;
  ctx.fillStyle = P.gold;
  ctx.fillText("MENFESS", 80 + kirimWidth, 350);

  ctx.font = `400 36px ${sans}`;
  ctx.fillStyle = "rgba(214,230,230,0.88)";
  wrapLines(ctx, session.line, 1420)
    .slice(0, 2)
    .forEach((line, index) => {
      ctx.fillText(line, 80, 430 + index * 50);
    });

  ctx.fillStyle = P.gold;
  ctx.font = `600 30px ${sans}`;
  ctx.fillText(urlLabel(options.target), 80, 632);

  ctx.textAlign = "center";
  ctx.fillStyle = P.gold;
  ctx.font = `700 26px ${sans}`;
  ctx.fillText("SCAN DI SINI", 2070, 78);

  ctx.fillStyle = P.white;
  roundedRect(ctx, 1820, 100, 500, 500, 36);
  ctx.fill();
  drawQr(ctx, options.qr, 1860, 140, 420);
}

function download(dataUrl: string, filename: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function DesignStudio({
  siteUrl,
}: {
  siteUrl: string;
}) {
  const { showToast } = useToast();
  const [targetUrl, setTargetUrl] = useState(() => normalizeTarget(siteUrl));
  const [session, setSession] = useState<SessionKey>("entrance");
  const [pamphletUrl, setPamphletUrl] = useState("");
  const [videotronUrl, setVideotronUrl] = useState("");
  const [qrUrl, setQrUrl] = useState("");
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [nonce, setNonce] = useState(0);

  const normalizedTarget = useMemo(() => normalizeTarget(targetUrl), [targetUrl]);

  useEffect(() => {
    let cancelled = false;

    const timer = window.setTimeout(async () => {
      setState("loading");
      try {
        await document.fonts.ready;
        const [logo, qrDataUrl] = await Promise.all([
          loadLogo(),
          QRCode.toDataURL(normalizedTarget, {
            width: 1400,
            margin: 2,
            errorCorrectionLevel: "H",
            color: { dark: P.deep, light: P.white },
          }),
        ]);
        const qrImage = await new Promise<HTMLImageElement>(
          (resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = () => reject(new Error("QR gagal dirender."));
            image.src = qrDataUrl;
          }
        );
        if (cancelled) return;

        const pamphletCanvas = document.createElement("canvas");
        await drawPamphlet(pamphletCanvas, {
          logo,
          qr: qrImage,
          session,
          target: normalizedTarget,
        });
        const videotronCanvas = document.createElement("canvas");
        await drawVideotron(videotronCanvas, {
          logo,
          qr: qrImage,
          session,
          target: normalizedTarget,
        });

        if (cancelled) return;
        setPamphletUrl(pamphletCanvas.toDataURL("image/png"));
        setVideotronUrl(videotronCanvas.toDataURL("image/png"));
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
  }, [normalizedTarget, session, nonce]);

  const downloadQr = useCallback(async () => {
    const dataUrl = await QRCode.toDataURL(normalizedTarget, {
      width: 1024,
      margin: 3,
      errorCorrectionLevel: "H",
      color: { dark: P.deep, light: P.white },
    });
    download(dataUrl, "qr-menfess-1024.png");
    showToast("QR PNG 1024 diunduh.", "success");
  }, [normalizedTarget, showToast]);

  const downloadPamphlet = useCallback(() => {
    if (!pamphletUrl) return;
    download(
      pamphletUrl,
      `pamflet-menfess-${session}-1080x1920.png`
    );
    showToast("Pamflet 1080 × 1920 diunduh.", "success");
  }, [pamphletUrl, session, showToast]);

  const downloadVideotron = useCallback(() => {
    if (!videotronUrl) return;
    download(
      videotronUrl,
      `videotron-menfess-${session}-2400x720.png`
    );
    showToast("Videotron 2400 × 720 diunduh.", "success");
  }, [videotronUrl, session, showToast]);

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <section className="glass-card space-y-6 rounded-3xl p-6 xl:col-span-5">
        <div>
          <h2 className="font-display text-base font-bold uppercase tracking-wider text-[#F5F1AD]">
            Desain Pamflet, Videotron, dan QR
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#D6E5E5]/70">
            Satu QR untuk tiga sesi penayangan. Unduh PNG, lalu cetak atau
            masukkan ke Resolume.
          </p>
        </div>

        <div>
          <label
            htmlFor="design-url"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#D8CE73]"
          >
            Alamat form yang dituju QR
          </label>
          <input
            id="design-url"
            type="url"
            value={targetUrl}
            onChange={(event) => setTargetUrl(event.target.value)}
            className="min-h-14 w-full rounded-xl border border-[#7084da]/35 bg-[#161d39]/85 px-4 py-4 text-base text-[#d6e6e6] focus:border-[#d8cf74] focus:outline-none"
          />
          <p className="mt-1.5 break-all text-[11px] text-[#d6e6e6]/60">
            QR berisi: {normalizedTarget}
          </p>
        </div>

        <fieldset>
          <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#D8CE73]">
            Waktu penayangan
          </legend>
          <div className="space-y-2">
            {(Object.keys(SESSIONS) as SessionKey[]).map((key) => {
              const item = SESSIONS[key];
              const active = session === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSession(key)}
                  className={`w-full rounded-xl border px-4 py-4 text-left transition ${
                    active
                      ? "border-[#D8CE73] bg-[#24305D]/90"
                      : "border-[#7084da]/25 bg-[#161d39]/60 hover:border-[#7084da]/60"
                  }`}
                >
                  <span className="block text-sm font-semibold text-[#F5F1AD]">
                    {item.label}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-[#D6E5E5]/70">
                    {item.line}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={downloadPamphlet}
            disabled={state !== "ready"}
            className="gold-glow-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            <span>Pamflet PNG</span>
          </button>
          <button
            type="button"
            onClick={downloadVideotron}
            disabled={state !== "ready"}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#D8CE73]/45 bg-[#24305D] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#F5F1AD] hover:bg-[#4154A0] disabled:opacity-60"
          >
            <ImageDown className="h-4 w-4" />
            <span>Videotron PNG</span>
          </button>
          <button
            type="button"
            onClick={downloadQr}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#7084da]/40 px-4 py-2.5 text-xs font-semibold text-[#D6E5E5] hover:border-[#D8CE73] sm:col-span-2"
          >
            <Download className="h-4 w-4" />
            <span>QR PNG 1024</span>
          </button>
        </div>

        <p className="text-[11px] leading-relaxed text-[#D6E5E5]/60">
          Pamflet 1080 × 1920 px untuk dicetak, videotron 2400 × 720 px untuk
          Resolume. QR memakai koreksi error level H agar tetap terbaca saat
          dicetak kecil.
        </p>
      </section>

      <section className="space-y-6 xl:col-span-7">
        {state === "error" && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/45 bg-amber-950/40 px-4 py-3 text-sm text-amber-100"
          >
            <span className="inline-flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Preview gagal dirender.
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
            <span className="font-display text-sm font-bold uppercase tracking-wider text-[#F5F1AD]">
              Pamflet cetak
            </span>
            <span className="font-mono text-[11px] text-[#D8CE73]">
              1080 × 1920 px
            </span>
          </figcaption>
          <div className="mx-auto w-full max-w-[300px] overflow-hidden rounded-2xl border border-[#D8CE73]/30 bg-[#121936]">
            {state === "ready" && pamphletUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={pamphletUrl}
                alt="Preview pamflet QR Menfess Natal UKK UNNES 2026"
                width={PAMPHLET.width}
                height={PAMPHLET.height}
                className="h-auto w-full"
              />
            ) : (
              <div
                className="flex aspect-[27/48] items-center justify-center text-center text-xs text-[#D6E5E5]/65"
                aria-live="polite"
              >
                {state === "error" ? (
                  "Preview tidak tersedia."
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menyiapkan pamflet...
                  </span>
                )}
              </div>
            )}
          </div>
        </figure>

        <figure className="glass-card rounded-3xl p-4 sm:p-5">
          <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-sm font-bold uppercase tracking-wider text-[#F5F1AD]">
              Videotron
            </span>
            <span className="font-mono text-[11px] text-[#D8CE73]">
              2400 × 720 px
            </span>
          </figcaption>
          <div className="aspect-[10/3] w-full overflow-hidden rounded-2xl border border-[#D8CE73]/30 bg-[#121936]">
            {state === "ready" && videotronUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={videotronUrl}
                alt="Preview videotron QR Menfess Natal UKK UNNES 2026"
                width={VIDEOTRON.width}
                height={VIDEOTRON.height}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="flex h-full items-center justify-center text-center text-xs text-[#D6E5E5]/65"
                aria-live="polite"
              >
                {state === "error" ? (
                  "Preview tidak tersedia."
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menyiapkan videotron...
                  </span>
                )}
              </div>
            )}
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
              <div className="aspect-square w-full animate-pulse rounded bg-slate-200" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-bold uppercase tracking-wider text-[#F5F1AD]">
              QR utama
            </p>
            <p className="mt-1 break-all text-[11px] leading-relaxed text-[#D6E5E5]/70">
              {normalizedTarget}
            </p>
          </div>
        </figure>
      </section>
    </div>
  );
}

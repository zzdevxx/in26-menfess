import {
  buildMenfessCardElement,
  messageBoxLimits,
  type JpgCardInput,
} from "@/lib/export-jpg";
import { withBasePath } from "@/lib/site";

interface FontFaceSpec {
  family: string;
  weight: 400 | 600 | 700;
  file: string;
}

const FONT_FACES: FontFaceSpec[] = [
  { family: "Cinzel", weight: 600, file: "cinzel-latin-600-normal.woff" },
  { family: "Cinzel", weight: 700, file: "cinzel-latin-700-normal.woff" },
  { family: "Plus Jakarta Sans", weight: 400, file: "plus-jakarta-sans-latin-400-normal.woff" },
  { family: "Plus Jakarta Sans", weight: 600, file: "plus-jakarta-sans-latin-600-normal.woff" },
  { family: "Plus Jakarta Sans", weight: 700, file: "plus-jakarta-sans-latin-700-normal.woff" },
];

let cachedFontFaces: Promise<ArrayBuffer[]> | null = null;
let cachedBackgroundDataUrl: Promise<string> | null = null;

function loadBackgroundDataUrl(): Promise<string> {
  if (!cachedBackgroundDataUrl) {
    cachedBackgroundDataUrl = fetch(withBasePath("/design/export-bg.png"))
      .then((res) => {
        if (!res.ok) throw new Error("Background kartu menfess tidak dapat dimuat.");
        return res.blob();
      })
      .then(
        (blob) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(blob);
          })
      );
  }
  return cachedBackgroundDataUrl;
}

function loadFontBuffers(): Promise<ArrayBuffer[]> {
  if (!cachedFontFaces) {
    cachedFontFaces = Promise.all(
      FONT_FACES.map(async (face) => {
        const res = await fetch(withBasePath(`/fonts/${face.file}`));
        if (!res.ok) throw new Error(`Font tidak dapat dimuat: ${face.file}`);
        return res.arrayBuffer();
      })
    );
  }
  return cachedFontFaces;
}

const MEASURE_FAMILY = "MenfessMeasure";
let measureContext: Promise<CanvasRenderingContext2D> | null = null;

/**
 * Uses the exact Plus Jakarta Sans bytes Satori renders with to measure text,
 * so the fitted size reflects real glyph widths instead of an average.
 */
function getMeasureContext(): Promise<CanvasRenderingContext2D> {
  if (!measureContext) {
    measureContext = (async () => {
      const buffers = await loadFontBuffers();
      const face = new FontFace(MEASURE_FAMILY, buffers[2]);
      await face.load();
      document.fonts.add(face);
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas tidak tersedia di browser ini.");
      return ctx;
    })();
  }
  return measureContext;
}

function wrapByWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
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

/**
 * Largest size whose measured line breaks still fit the invisible box. 3%
 * headroom absorbs Satori's own line-break rounding so text never spills out.
 */
async function fitMessageFontSize(text: string): Promise<number> {
  const ctx = await getMeasureContext();
  const limits = messageBoxLimits();
  const maxWidth = limits.width * 0.97;
  const maxHeight = limits.height * 0.97;

  for (let size = 240; size >= 24; size -= 2) {
    ctx.font = `400 ${size}px ${MEASURE_FAMILY}`;
    const lines = wrapByWidth(ctx, text, maxWidth);
    const widest = Math.max(
      ...lines.map((line) => ctx.measureText(line).width)
    );
    if (widest <= maxWidth && lines.length * size * 1.3 <= maxHeight) {
      return size;
    }
  }
  return 24;
}

function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function embedFonts(svg: string, buffers: ArrayBuffer[]): string {
  const css = FONT_FACES.map((face, index) => {
    const source = `data:font/woff;base64,${bufferToBase64(buffers[index])}`;
    return `@font-face{font-family:'${face.family}';font-weight:${face.weight};src:url('${source}') format('woff');}`;
  }).join("");
  const style = `<style><![CDATA[${css}]]></style>`;
  const openEnd = svg.indexOf(">");
  if (openEnd === -1) return svg;
  return svg.slice(0, openEnd + 1) + style + svg.slice(openEnd + 1);
}

/**
 * Render the 2400x720 menfess card to a JPEG Blob entirely in the browser
 * (satori SVG -> embedded fonts -> canvas -> JPEG), so production hosting on
 * Cloudflare Workers free tier never pays the CPU cost server-side.
 */
export async function renderMenfessJpgClient(input: JpgCardInput): Promise<Blob> {
  const [{ default: satori }, buffers, backgroundSrc] = await Promise.all([
    import("satori"),
    loadFontBuffers(),
    loadBackgroundDataUrl(),
  ]);
  const messageFontSize = await fitMessageFontSize(input.message);

  const svg = await satori(
    buildMenfessCardElement({ ...input, backgroundSrc, messageFontSize }),
    {
    width: 2400,
    height: 720,
    fonts: FONT_FACES.map((face, index) => ({
      name: face.family,
      data: buffers[index],
      weight: face.weight,
      style: "normal" as const,
    })),
  });

  const svgWithFonts = embedFonts(svg, buffers);
  const svgUrl = URL.createObjectURL(
    new Blob([svgWithFonts], { type: "image/svg+xml;charset=utf-8" })
  );

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Gagal merender gambar kartu menfess."));
      image.src = svgUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = 2400;
    canvas.height = 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas tidak tersedia di browser ini.");
    ctx.drawImage(img, 0, 0, 2400, 720);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Gagal menghasilkan file JPG."));
        },
        "image/jpeg",
        0.94
      );
    });
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

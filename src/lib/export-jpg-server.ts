import fs from "node:fs/promises";
import path from "node:path";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";
import {
  buildMenfessCardElement,
  type JpgCardInput,
} from "@/lib/export-jpg";

interface LoadedFonts {
  cinzelBold: Buffer;
  cinzelSemiBold: Buffer;
  jakartaRegular: Buffer;
  jakartaSemiBold: Buffer;
  jakartaBold: Buffer;
}

let cachedFonts: LoadedFonts | null = null;

async function loadLocalFonts(): Promise<LoadedFonts> {
  if (cachedFonts) return cachedFonts;

  const fontDir = path.join(process.cwd(), "src", "assets", "fonts");
  const [
    cinzelBold,
    cinzelSemiBold,
    jakartaRegular,
    jakartaSemiBold,
    jakartaBold,
  ] = await Promise.all([
    fs.readFile(path.join(fontDir, "cinzel-latin-700-normal.woff")),
    fs.readFile(path.join(fontDir, "cinzel-latin-600-normal.woff")),
    fs.readFile(path.join(fontDir, "plus-jakarta-sans-latin-400-normal.woff")),
    fs.readFile(path.join(fontDir, "plus-jakarta-sans-latin-600-normal.woff")),
    fs.readFile(path.join(fontDir, "plus-jakarta-sans-latin-700-normal.woff")),
  ]);

  cachedFonts = {
    cinzelBold,
    cinzelSemiBold,
    jakartaRegular,
    jakartaSemiBold,
    jakartaBold,
  };
  return cachedFonts;
}

export async function renderMenfessJpg2400x720(
  input: JpgCardInput
): Promise<Buffer> {
  const fonts = await loadLocalFonts();
  const cardTree = buildMenfessCardElement(input);

  const svg = await satori(cardTree, {
    width: 2400,
    height: 720,
    fonts: [
      { name: "Cinzel", data: fonts.cinzelSemiBold, weight: 600, style: "normal" },
      { name: "Cinzel", data: fonts.cinzelBold, weight: 700, style: "normal" },
      { name: "Plus Jakarta Sans", data: fonts.jakartaRegular, weight: 400, style: "normal" },
      { name: "Plus Jakarta Sans", data: fonts.jakartaSemiBold, weight: 600, style: "normal" },
      { name: "Plus Jakarta Sans", data: fonts.jakartaBold, weight: 700, style: "normal" },
    ],
  });

  const resvg = new Resvg(svg, {
    fitTo: {
      mode: "width",
      value: 2400,
    },
  });

  const pngBuffer = resvg.render().asPng();

  return sharp(pngBuffer)
    .resize(2400, 720, { fit: "fill" })
    .jpeg({ quality: 94, mozjpeg: true })
    .toBuffer();
}

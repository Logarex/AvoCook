import { toQR } from "toqr";
import { wineTitle } from "./cellar";
import type { Wine } from "./types";

/** Link printed on a bottle sticker: scanning it opens the wine in AvoCook. */
export const wineLink = (id: string) => `avocook://wine/${encodeURIComponent(id)}`;

/** Reads a scanned sticker back. */
export function wineIdFromQr(data: string): string | null {
  const match = /^avocook:\/\/wine\/([^/?#]+)/i.exec(data.trim());
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

/** QR code as one SVG path, with the four-module quiet zone scanners need. */
export function qrSvg(content: string, size = 120): string {
  const bits = toQR(content);
  const modules = Math.round(Math.sqrt(bits.length));
  const quiet = 4;
  const total = modules + quiet * 2;
  let path = "";
  for (let y = 0; y < modules; y += 1) {
    for (let x = 0; x < modules; x += 1) {
      if (bits[y * modules + x]) path += `M${x + quiet} ${y + quiet}h1v1h-1z`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
}

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

/** A4 sheet of stickers (3 × 8), one per bottle or one per wine. */
export function qrLabelsHtml(wines: Wine[], perBottle: boolean, title: string): string {
  const stickers = wines.flatMap((wine) => Array.from({ length: perBottle ? Math.max(1, wine.quantity) : 1 }, () => wine)).slice(0, 240);
  const cells = stickers
    .map((wine) => `<div class="label">${qrSvg(wineLink(wine.id), 90)}<div class="text"><strong>${escape(wineTitle(wine))}</strong>${wine.producer ? `<span>${escape(wine.producer)}</span>` : ""}${wine.location ? `<span>${escape(wine.location)}</span>` : ""}</div></div>`)
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escape(title)}</title><style>
@page { size: A4; margin: 10mm; }
body { margin: 0; font-family: -apple-system, Roboto, Helvetica, Arial, sans-serif; }
.sheet { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm; }
.label { display: flex; align-items: center; gap: 3mm; height: 31mm; border: 0.2mm dashed #bbb; padding: 2mm; box-sizing: border-box; break-inside: avoid; overflow: hidden; }
.label svg { flex: none; width: 24mm; height: 24mm; }
.text { display: flex; flex-direction: column; gap: 1mm; font-size: 8.5pt; line-height: 1.2; min-width: 0; }
.text span { color: #444; font-size: 7.5pt; }
</style></head><body><div class="sheet">${cells}</div></body></html>`;
}

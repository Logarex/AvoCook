import { APP_VERSION } from "../../version";
import { findAppellation, foldAppellation, type Appellation } from "./appellations";
import { completeDraft, isWineColor } from "./cellar";
import type { DataSource, Wine, WineColor, WineDraft } from "./types";

/** Text read from a label or invoice; a line may carry its size on the photo. */
export type TextLine = string | { text: string; height?: number };

const lineText = (line: TextLine) => (typeof line === "string" ? line : line.text).replace(/\s+/g, " ").trim();
const lineHeight = (line: TextLine) => (typeof line === "string" ? 0 : line.height ?? 0);

const COLOR_WORDS: [WineColor, string[]][] = [
  ["sparkling", ["brut", "cremant", "champagne", "mousseux", "petillant", "sparkling", "sekt", "cava", "prosecco", "spumante", "franciacorta", "extra dry", "methode traditionnelle", "metodo classico", "mousserende"]],
  ["fortified", ["porto", "port wine", "banyuls", "maury", "rivesaltes", "madeira", "madere", "jerez", "sherry", "marsala", "vin doux naturel", "pineau"]],
  ["sweet", ["moelleux", "liquoreux", "doux", "sweet", "suss", "dulce", "dolce", "sod ", "vendanges tardives", "selection de grains nobles", "late harvest", "auslese", "beerenauslese", "sauternes", "tokaji"]],
  ["rose", ["rose", "rosado", "rosato", "gris de", "oeil de perdrix"]],
  ["white", ["blanc", "white", "weiss", "weisswein", "blanco", "bianco", "hvid", "branco"]],
  ["red", ["rouge", "red", "rot", "rotwein", "tinto", "rosso", "rod ", "rodvin"]],
];

const PRODUCER = /\b(ch[aâ]teau|chateau|domaine|dom\.|clos|maison|cave|caves|vignobles?|weingut|bodegas?|cantina|tenuta|quinta|mas|cellier|famille|estate|winery)\b/i;
const YEAR = /\b(19[5-9]\d|20[0-9]\d)\b/g;
const HAS_YEAR = /\b(19[5-9]\d|20[0-9]\d)\b/;
const SIZE = /\b(\d{2,4}(?:[.,]\d)?)\s*(cl|ml|l)\b/i;

function detectColor(folded: string, appellation?: Appellation): WineColor | undefined {
  for (const [color, words] of COLOR_WORDS) {
    if (words.some((word) => folded.includes(` ${foldAppellation(word)}${word.endsWith(" ") ? " " : ""}`))) {
      if (!appellation || appellation.colors[color]) return color;
    }
  }
  const colors = appellation ? (Object.keys(appellation.colors) as WineColor[]) : [];
  return colors.length === 1 ? colors[0] : undefined;
}

function detectVintage(lines: string[], currentYear: number): number | undefined {
  const candidates: { year: number; alone: boolean }[] = [];
  for (const line of lines) {
    if (/\b(depuis|since|seit|desde|dal|fond|founded|est\.|siden)\b/i.test(line)) continue;
    for (const match of line.matchAll(YEAR)) {
      const year = Number(match[1]);
      if (year <= currentYear) candidates.push({ year, alone: line.replace(/[^0-9]/g, "") === match[1] });
    }
  }
  return (candidates.find((candidate) => candidate.alone) ?? candidates[0])?.year;
}

function detectSize(text: string): number | undefined {
  const match = SIZE.exec(text);
  if (!match) return undefined;
  const amount = Number(match[1].replace(",", "."));
  const cl = match[2].toLowerCase() === "ml" ? amount / 10 : match[2].toLowerCase() === "l" ? amount * 100 : amount;
  const rounded = Math.round(cl);
  return rounded >= 10 && rounded <= 3000 ? rounded : undefined;
}

const titleCase = (value: string) =>
  value.length > 3 && value === value.toUpperCase()
    ? value.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_, sep: string, letter: string) => sep + letter.toUpperCase())
    : value;

/**
 * Turns the text of a label (or a product name) into a draft. Every field
 * read this way is flagged as uncertain: the person confirms it.
 */
export function wineDraftFromText(input: TextLine[], source: DataSource, currentYear = new Date().getFullYear()): WineDraft | null {
  const lines = input.map(lineText).filter((line) => line.length > 1);
  if (!lines.length) return null;
  const all = lines.join("\n");
  const folded = ` ${foldAppellation(all)} `;
  const appellation = findAppellation(all);
  const color = detectColor(folded, appellation);
  const vintage = detectVintage(lines, currentYear);
  const producerLine = lines.find((line) => PRODUCER.test(line) && line.length <= 80);
  const tallest = [...input]
    .filter((line) => lineText(line).length > 2 && !HAS_YEAR.test(lineText(line)))
    .sort((a, b) => lineHeight(b) - lineHeight(a))[0];
  const name = appellation?.name ?? (tallest ? titleCase(lineText(tallest)) : titleCase(lines[0]));
  if (!appellation && !color && !producerLine && !vintage) return null;
  const draft: WineDraft = {
    name: name.slice(0, 200),
    color: color ?? "red",
    ...(producerLine && titleCase(producerLine) !== name ? { producer: titleCase(producerLine).slice(0, 200) } : {}),
    ...(appellation ? { appellationId: appellation.id, appellation: appellation.name } : {}),
    ...(vintage ? { vintage } : {}),
    ...(detectSize(all) ? { size: detectSize(all) } : {}),
    uncertain: ["name", "vintage", "color", ...(producerLine ? (["producer"] as (keyof Wine)[]) : [])],
  };
  return completeDraft(draft);
}

// ---------- Invoices ----------

const MONEY = /(\d{1,6}(?:[  .]\d{3})*[.,]\d{2})(?!\d)/g;
const QUANTITY_BEFORE = /(?:^|\s)(\d{1,3})\s*(?:x|×|\*|bt|btl|btles?|bouteilles?|bottles?|cols?|flaschen?|botellas?|bottiglie|flasker)\b/i;
const QUANTITY_AFTER = /(?:x|×|qt[ée]?|qty|quantit[ée]?|menge|cantidad|antal)\s*:?\s*(\d{1,3})\b/i;

const money = (value: string) => Number(value.replace(/[  ]/g, "").replace(/\.(?=\d{3}(?:\D|$))/g, "").replace(",", "."));

export type InvoiceLine = WineDraft & { quantity: number };

/** Shipping, totals, taxes and discounts are never wines, even when they mention a place. */
const NOT_A_WINE = /\b(frais|livraison|port\s+(?:offert|gratuit|dû)|shipping|delivery|versand|lieferung|env[ií]o|spedizione|fragt|levering|total|sous-total|subtotal|tva|vat|mwst|iva|moms|remise|rabais|discount|rabatt|descuento|sconto|caution|consigne|deposit|pfand)\b/i;

/**
 * Finds the wines on an invoice: one line per wine with a quantity and
 * prices. Lines that do not look like wine are ignored, never guessed.
 */
export function invoiceDrafts(input: TextLine[], currentYear = new Date().getFullYear()): InvoiceLine[] {
  const drafts: InvoiceLine[] = [];
  for (const raw of input.map(lineText)) {
    if (NOT_A_WINE.test(raw)) continue;
    const folded = ` ${foldAppellation(raw)} `;
    const appellation = findAppellation(raw);
    const looksLikeWine = appellation || PRODUCER.test(raw) || COLOR_WORDS.some(([, words]) => words.some((word) => folded.includes(` ${foldAppellation(word)} `)));
    if (!looksLikeWine) continue;
    const amounts = [...raw.matchAll(MONEY)].map((match) => money(match[1])).filter((value) => value > 0);
    const yearless = raw.replace(YEAR, " ");
    const quantityMatch = QUANTITY_BEFORE.exec(yearless) ?? QUANTITY_AFTER.exec(yearless);
    let quantity = quantityMatch ? Number(quantityMatch[1]) : undefined;
    let unit: number | undefined;
    if (amounts.length >= 2) {
      const [a, b] = [amounts[amounts.length - 2], amounts[amounts.length - 1]];
      if (quantity && Math.abs(a * quantity - b) < 0.05) unit = a;
      else if (!quantity && a > 0 && Number.isInteger(Math.round((b / a) * 100) / 100) && b / a <= 240) {
        quantity = Math.round(b / a);
        unit = a;
      } else unit = Math.min(a, b);
    } else if (amounts.length === 1) {
      unit = quantity && quantity > 1 && amounts[0] / quantity >= 3 ? undefined : amounts[0];
    }
    const label = raw.replace(MONEY, " ").replace(QUANTITY_BEFORE, " ").replace(/\s+/g, " ").trim();
    const draft = wineDraftFromText([label], "invoice", currentYear);
    if (!draft) continue;
    drafts.push({
      ...draft,
      quantity: Math.max(1, Math.min(quantity ?? 1, 999)),
      ...(unit !== undefined && unit < 100_000 ? { purchasePrice: Math.round(unit * 100) / 100 } : {}),
      uncertain: [...(draft.uncertain ?? []), "quantity", "purchasePrice"],
    });
  }
  return drafts;
}

// ---------- Barcodes (Open Food Facts) ----------

export type WineProduct = { barcode: string; name: string; brand?: string; quantity?: string };

export function parseWineProduct(barcode: string, data: unknown, language: string): WineProduct | null {
  const product = (data as { product?: Record<string, unknown> } | null)?.product;
  if (!product) return null;
  const localized = product[`product_name_${language}`];
  const name = typeof localized === "string" && localized.trim() ? localized : product.product_name;
  if (typeof name !== "string" || !name.trim()) return null;
  const brand = typeof product.brands === "string" ? product.brands.split(",")[0].trim() : undefined;
  return { barcode, name: name.trim(), ...(brand ? { brand } : {}), ...(typeof product.quantity === "string" ? { quantity: product.quantity } : {}) };
}

/**
 * Open Food Facts knows some wines by their barcode. One barcode is often
 * shared by several vintages: the vintage is always asked again.
 */
export async function lookupWineBarcode(barcode: string, language: string, signal?: AbortSignal): Promise<WineDraft | null> {
  if (!/^\d{8,14}$/.test(barcode)) throw new Error("invalidBarcode");
  const lang = language.split("-")[0].replace(/[^a-z]/g, "");
  const fields = `product_name,product_name_${lang},brands,quantity`;
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) controller.abort();
  const timeout = setTimeout(abort, 15_000);
  try {
    const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}?fields=${fields}`, {
      signal: controller.signal,
      headers: { "User-Agent": `AvoCook/${APP_VERSION} (https://github.com/Logarex/AvoCook)` },
    });
    if (response.status === 404) return { name: "", color: "red", barcode, uncertain: ["name", "color", "vintage"] };
    if (!response.ok) throw new Error("productNetworkError");
    const product = parseWineProduct(barcode, await response.json(), lang);
    if (!product) return { name: "", color: "red", barcode, uncertain: ["name", "color", "vintage"] };
    return draftFromProduct(product);
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
  }
}

export function draftFromProduct(product: WineProduct): WineDraft {
  const parsed = wineDraftFromText([product.name, product.brand ?? "", product.quantity ?? ""], "barcode");
  const base: WineDraft = parsed ?? { name: product.name.slice(0, 200), color: "red" };
  const { vintage: _vintage, ...withoutVintage } = base;
  return {
    ...withoutVintage,
    // The product name is often more precise than the appellation alone.
    name: product.name.slice(0, 200),
    ...(product.brand && !base.producer ? { producer: product.brand.slice(0, 200) } : {}),
    barcode: product.barcode,
    uncertain: ["vintage", "color", ...(parsed ? [] : (["name"] as (keyof Wine)[]))],
  };
}

export const safeColor = (value: unknown, fallback: WineColor = "red"): WineColor => (isWineColor(value) ? value : fallback);

type Box = { text: string; x: number; y: number; width: number; height: number };

/** Invoice photos: every piece on the same printed row, left to right, whatever the gap between columns. */
export function invoiceRows(boxes: Box[]): string[] {
  const rows: { y: number; height: number; parts: Box[] }[] = [];
  for (const box of [...boxes].filter((item) => item.text.trim() && item.height > 0).sort((a, b) => a.y - b.y)) {
    const row = rows.find((candidate) => {
      const overlap = Math.min(candidate.y + candidate.height, box.y + box.height) - Math.max(candidate.y, box.y);
      return overlap > 0.5 * Math.min(candidate.height, box.height);
    });
    if (row) row.parts.push(box);
    else rows.push({ y: box.y, height: box.height, parts: [box] });
  }
  return rows.map((row) => row.parts.sort((a, b) => a.x - b.x).map((part) => part.text.trim()).join("  "));
}

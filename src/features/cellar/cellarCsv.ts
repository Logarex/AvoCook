import { foldAppellation } from "./appellations";
import { completeDraft, wineStage } from "./cellar";
import { WINE_COLORS, type Wine, type WineColor, type WineDraft } from "./types";

/**
 * Spreadsheet import and export. Excel, Numbers, LibreOffice and most cellar
 * apps (CellarTracker, Vivino exports…) can save CSV: columns are recognised
 * by their name in six languages, whatever their order.
 */
export type CsvField =
  | "name" | "producer" | "appellation" | "region" | "country" | "color" | "vintage" | "quantity"
  | "price" | "value" | "location" | "grapes" | "size" | "from" | "until" | "notes" | "barcode";

const HEADERS: Record<CsvField, string[]> = {
  name: ["name", "nom", "vin", "wine", "cuvee", "wein", "vino", "label", "etiquette", "designation", "produit", "product"],
  producer: ["producer", "producteur", "domaine", "chateau", "winery", "weingut", "bodega", "productor", "produttore", "producent", "vigneron", "maker"],
  appellation: ["appellation", "aoc", "aop", "igp", "denomination", "lage", "denominacion", "denominazione", "subregion"],
  region: ["region", "regione", "anbaugebiet", "area"],
  country: ["country", "pays", "land", "pais", "paese"],
  color: ["color", "colour", "couleur", "type", "farbe", "tipo", "farve", "categorie", "category"],
  vintage: ["vintage", "millesime", "annee", "year", "jahrgang", "anada", "cosecha", "annata", "argang", "aar"],
  quantity: ["quantity", "quantite", "qte", "qty", "bouteilles", "bottles", "stock", "nombre", "menge", "anzahl", "cantidad", "quantita", "antal", "count"],
  price: ["price", "prix", "prix d achat", "purchase price", "cost", "cout", "preis", "precio", "prezzo", "pris", "kaufpreis"],
  value: ["value", "valeur", "estimated value", "valeur estimee", "wert", "valor", "valore", "vaerdi"],
  location: ["location", "emplacement", "casier", "rack", "bin", "lagerort", "ubicacion", "posizione", "placering", "cave", "cellar"],
  grapes: ["grapes", "cepages", "cepage", "varietal", "variety", "rebsorte", "uva", "uvas", "druer", "masterVarietal"],
  size: ["size", "contenance", "format", "volume", "flaschengrosse", "formato", "storrelse"],
  from: ["from", "a boire a partir de", "boire a partir", "begin", "beginconsume", "drink from", "trinkreif ab", "desde", "da bere dal", "drikkes fra", "apogee debut"],
  until: ["until", "a boire avant", "boire avant", "end", "endconsume", "drink by", "drink until", "trinken bis", "hasta", "entro", "drikkes senest", "apogee fin", "garde"],
  notes: ["notes", "note", "commentaire", "comments", "remarques", "notiz", "notas", "commento", "bemaerkning"],
  barcode: ["barcode", "ean", "code barre", "code barres", "gtin", "upc", "strichcode"],
};

const COLOR_VALUES: Record<WineColor, string[]> = {
  red: ["red", "rouge", "rot", "tinto", "rosso", "rod", "r"],
  white: ["white", "blanc", "weiss", "blanco", "bianco", "hvid", "b", "w"],
  rose: ["rose", "rosado", "rosato", "pink"],
  sparkling: ["sparkling", "petillant", "effervescent", "mousseux", "champagne", "schaumwein", "espumoso", "spumante", "mousserende", "bulles"],
  sweet: ["sweet", "moelleux", "liquoreux", "doux", "dessert", "suss", "dulce", "dolce", "sod"],
  fortified: ["fortified", "mute", "vin doux naturel", "vdn", "porto", "port", "likorwein", "generoso", "liquoroso", "hedvin"],
};

const fold = (value: string) => foldAppellation(value).replace(/\s+/g, " ").trim();

/** Splits CSV text: comma, semicolon or tab, with quoted fields. */
export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^﻿/, "");
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? "";
  const counts = [",", ";", "\t"].map((separator) => [separator, firstLine.split(separator).length] as const);
  const separator = counts.sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < clean.length; i += 1) {
    const char = clean[i];
    if (quoted) {
      if (char === '"' && clean[i + 1] === '"') { field += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"' && !field) quoted = true;
    else if (char === separator) { row.push(field); field = ""; }
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && clean[i + 1] === "\n") i += 1;
      row.push(field); field = "";
      if (row.some((cell) => cell.trim())) rows.push(row);
      row = [];
    } else field += char;
  }
  row.push(field);
  if (row.some((cell) => cell.trim())) rows.push(row);
  return rows.map((cells) => cells.map((cell) => cell.trim()));
}

/** Which column holds which field, from the header row. */
export function mapCsvColumns(header: string[]): Partial<Record<CsvField, number>> {
  const mapping: Partial<Record<CsvField, number>> = {};
  const folded = header.map(fold);
  // Exact names first, then names that contain a known word ("Prix d'achat TTC").
  for (const pass of ["exact", "partial"] as const) {
    (Object.keys(HEADERS) as CsvField[]).forEach((field) => {
      if (mapping[field] !== undefined) return;
      const words = HEADERS[field].map(fold);
      const index = folded.findIndex((cell, column) =>
        !Object.values(mapping).includes(column) &&
        words.some((word) => (pass === "exact" ? cell === word : cell.split(" ").includes(word) || (word.includes(" ") && cell.includes(word)))),
      );
      if (index >= 0) mapping[field] = index;
    });
  }
  return mapping;
}

function readColor(value: string | undefined): WineColor | undefined {
  if (!value) return undefined;
  const folded = fold(value);
  return (WINE_COLORS as readonly WineColor[]).find((color) => COLOR_VALUES[color].some((word) => folded === word || folded.split(" ").includes(word)));
}

const readNumber = (value: string | undefined) => {
  if (!value) return undefined;
  const number = Number(value.replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3}(?:\D|$))/g, "").replace(",", "."));
  return Number.isFinite(number) ? number : undefined;
};
const readYear = (value: string | undefined) => {
  const match = value?.match(/\b(1[89]\d\d|2[01]\d\d)\b/);
  return match ? Number(match[1]) : undefined;
};
const readSize = (value: string | undefined) => {
  const match = value?.match(/(\d+(?:[.,]\d+)?)\s*(cl|ml|l)?/i);
  if (!match) return undefined;
  const amount = Number(match[1].replace(",", "."));
  const unit = (match[2] ?? (amount < 10 ? "l" : amount > 300 ? "ml" : "cl")).toLowerCase();
  const cl = Math.round(unit === "ml" ? amount / 10 : unit === "l" ? amount * 100 : amount);
  return cl > 0 && cl <= 3000 ? cl : undefined;
};

export type CsvImport = { drafts: (WineDraft & { quantity: number })[]; skipped: number; mapping: Partial<Record<CsvField, number>> };

/** Reads a whole spreadsheet. Rows without a name are skipped and counted. */
export function cellarFromCsv(text: string, today = new Date().toISOString().slice(0, 10)): CsvImport {
  const rows = parseCsv(text);
  if (rows.length < 2) return { drafts: [], skipped: 0, mapping: {} };
  const mapping = mapCsvColumns(rows[0]);
  const cell = (row: string[], field: CsvField) => (mapping[field] !== undefined ? row[mapping[field]!]?.trim() || undefined : undefined);
  const drafts: CsvImport["drafts"] = [];
  let skipped = 0;
  for (const row of rows.slice(1)) {
    const name = cell(row, "name") ?? cell(row, "appellation");
    if (!name) { skipped += 1; continue; }
    const quantity = Math.round(readNumber(cell(row, "quantity")) ?? 1);
    if (quantity <= 0) { skipped += 1; continue; }
    const from = readYear(cell(row, "from"));
    const until = readYear(cell(row, "until"));
    const price = readNumber(cell(row, "price"));
    const value = readNumber(cell(row, "value"));
    const barcode = cell(row, "barcode")?.replace(/\D/g, "");
    const draft: WineDraft & { quantity: number } = {
      name: name.slice(0, 200),
      color: readColor(cell(row, "color")) ?? "red",
      quantity: Math.min(quantity, 100_000),
      ...(cell(row, "producer") ? { producer: cell(row, "producer")!.slice(0, 200) } : {}),
      ...(cell(row, "appellation") ? { appellation: cell(row, "appellation")!.slice(0, 200) } : {}),
      ...(cell(row, "region") ? { region: cell(row, "region")!.slice(0, 120) } : {}),
      ...(cell(row, "country") ? { country: cell(row, "country")!.slice(0, 60) } : {}),
      ...(readYear(cell(row, "vintage")) ? { vintage: readYear(cell(row, "vintage")) } : {}),
      ...(price !== undefined && price >= 0 ? { purchasePrice: price } : {}),
      ...(value !== undefined && value >= 0 ? { value: { amount: value, date: today, source: "file" as const } } : {}),
      ...(cell(row, "location") ? { location: cell(row, "location")!.slice(0, 200) } : {}),
      ...(cell(row, "grapes") ? { grapes: cell(row, "grapes")!.split(/[,/;+]/).map((grape) => grape.trim()).filter(Boolean).slice(0, 20) } : {}),
      ...(readSize(cell(row, "size")) ? { size: readSize(cell(row, "size")) } : {}),
      ...(cell(row, "notes") ? { notes: cell(row, "notes")!.slice(0, 4000) } : {}),
      ...(barcode && /^\d{8,14}$/.test(barcode) ? { barcode } : {}),
      ...(from || until ? { window: { from, until, source: "file" as const } } : {}),
    };
    // Without a colour column the catalogue knows the colour of single-colour appellations.
    const completed = completeDraft(draft);
    drafts.push({ ...completed, quantity: draft.quantity, ...(readColor(cell(row, "color")) ? { color: draft.color } : {}) });
  }
  return { drafts, skipped, mapping };
}

const csvCell = (value: string | number | undefined) => {
  const text = value === undefined ? "" : String(value);
  return /[",;\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** Export that re-imports as is, and opens in any spreadsheet. */
export function cellarToCsv(wines: Wine[], labels: Record<CsvField | "stage", string>, stageLabel: (stage: ReturnType<typeof wineStage>) => string, colorLabel: (color: WineColor) => string): string {
  const fields: (CsvField | "stage")[] = ["name", "producer", "appellation", "region", "country", "color", "vintage", "quantity", "size", "price", "value", "location", "grapes", "from", "until", "stage", "barcode", "notes"];
  const lines = [fields.map((field) => csvCell(labels[field])).join(";")];
  for (const wine of wines) {
    const values: Record<(typeof fields)[number], string | number | undefined> = {
      name: wine.name, producer: wine.producer, appellation: wine.appellation, region: wine.region, country: wine.country,
      color: colorLabel(wine.color), vintage: wine.vintage, quantity: wine.quantity, size: wine.size ?? 75,
      price: wine.purchasePrice, value: wine.value?.amount, location: wine.location, grapes: wine.grapes?.join(", "),
      from: wine.window?.from, until: wine.window?.until, stage: stageLabel(wineStage(wine)), barcode: wine.barcode, notes: wine.notes,
    };
    lines.push(fields.map((field) => csvCell(values[field])).join(";"));
  }
  return `﻿${lines.join("\r\n")}\r\n`;
}

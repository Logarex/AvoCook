import { appellationById, DEFAULT_WINDOWS, findAppellation, type Appellation } from "./appellations";
import {
  WINE_COLORS,
  WINE_MOVE_REASONS,
  type DataSource,
  type DrinkingWindow,
  type Tasting,
  type Wine,
  type WineColor,
  type WineDraft,
  type WineMove,
  type WineMoveReason,
  type WineStage,
} from "./types";

const DATA_SOURCES: DataSource[] = ["user", "catalog", "barcode", "label", "invoice", "file", "assistant"];
const MAX_WINES = 5000;
const MAX_MOVES = 20000;
const MIN_VINTAGE = 1800;

const text = (value: unknown, max = 300): value is string => typeof value === "string" && value.length <= max;
const optionalText = (value: unknown, max = 300) => value === undefined || text(value, max);
const year = (value: unknown) => Number.isInteger(value) && (value as number) >= MIN_VINTAGE && (value as number) <= 2200;
const optionalYear = (value: unknown) => value === undefined || year(value);
const money = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1_000_000;
const isoDate = (value: unknown) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

export const isWineColor = (value: unknown): value is WineColor =>
  typeof value === "string" && (WINE_COLORS as readonly string[]).includes(value);

function validWindow(value: unknown): value is DrinkingWindow {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const window = value as DrinkingWindow;
  const bounds = [window.from, window.peakFrom, window.peakUntil, window.until];
  if (!bounds.every(optionalYear) || !DATA_SOURCES.includes(window.source)) return false;
  const known = bounds.filter((bound): bound is number => bound !== undefined);
  return known.every((bound, index) => index === 0 || bound >= known[index - 1]);
}

function validTasting(value: unknown): value is Tasting {
  if (!value || typeof value !== "object") return false;
  const tasting = value as Tasting;
  return text(tasting.id, 80) && isoDate(tasting.date) && Number.isInteger(tasting.rating) &&
    tasting.rating >= 0 && tasting.rating <= 5 && text(tasting.notes, 4000);
}

export function isWine(value: unknown): value is Wine {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const wine = value as Wine;
  return (
    text(wine.id, 80) && !!wine.id &&
    text(wine.name, 200) && !!wine.name.trim() &&
    optionalText(wine.producer, 200) &&
    optionalText(wine.appellationId, 80) &&
    optionalText(wine.appellation, 200) &&
    optionalText(wine.region, 120) &&
    optionalText(wine.country, 60) &&
    isWineColor(wine.color) &&
    optionalYear(wine.vintage) &&
    (wine.grapes === undefined || (Array.isArray(wine.grapes) && wine.grapes.length <= 20 && wine.grapes.every((grape) => text(grape, 80)))) &&
    Number.isInteger(wine.quantity) && wine.quantity >= 0 && wine.quantity <= 100_000 &&
    (wine.size === undefined || (Number.isInteger(wine.size) && wine.size > 0 && wine.size <= 3000)) &&
    optionalText(wine.location, 200) &&
    (wine.barcode === undefined || (text(wine.barcode) && /^\d{8,14}$/.test(wine.barcode))) &&
    (wine.purchasePrice === undefined || money(wine.purchasePrice)) &&
    (wine.value === undefined || (money(wine.value.amount) && isoDate(wine.value.date) && DATA_SOURCES.includes(wine.value.source))) &&
    (wine.window === undefined || validWindow(wine.window)) &&
    optionalText(wine.notes, 4000) &&
    (wine.tastings === undefined || (Array.isArray(wine.tastings) && wine.tastings.length <= 500 && wine.tastings.every(validTasting))) &&
    isoDate(wine.addedAt)
  );
}

export function isWineMove(value: unknown): value is WineMove {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const move = value as WineMove;
  return (
    text(move.id, 80) && !!move.id && text(move.wineId, 80) && isoDate(move.date) &&
    Number.isInteger(move.delta) && move.delta !== 0 && Math.abs(move.delta) <= 100_000 &&
    (WINE_MOVE_REASONS as readonly string[]).includes(move.reason) &&
    (move.price === undefined || money(move.price)) &&
    optionalText(move.mealId, 80)
  );
}

/** Strict check used by the kitchen file loader, backups and sync. */
export function validCellar(wines: unknown, moves: unknown): boolean {
  if (wines !== undefined && (!Array.isArray(wines) || wines.length > MAX_WINES || !wines.every(isWine))) return false;
  if (moves !== undefined && (!Array.isArray(moves) || moves.length > MAX_MOVES || !moves.every(isWineMove))) return false;
  const ids = (rows: { id: string }[] | undefined) => !rows || new Set(rows.map((row) => row.id)).size === rows.length;
  return ids(wines as Wine[] | undefined) && ids(moves as WineMove[] | undefined);
}

/** Window from the catalogue (or a sensible default for the colour) when the vintage is known. */
export function estimateWindow(color: WineColor, vintage: number | undefined, appellation?: Appellation): DrinkingWindow | undefined {
  if (!vintage) return undefined;
  const offsets = appellation?.colors[color] ?? DEFAULT_WINDOWS[color];
  const [from, peakFrom, peakUntil, until] = offsets;
  return {
    from: vintage + from,
    peakFrom: vintage + peakFrom,
    peakUntil: vintage + peakUntil,
    until: vintage + until,
    source: "catalog",
  };
}

/** Where a wine stands this year. */
export function wineStage(wine: Pick<Wine, "window" | "color" | "vintage">, currentYear = new Date().getFullYear()): WineStage {
  const window = wine.window;
  if (!window || (window.from === undefined && window.until === undefined && window.peakFrom === undefined)) return "unknown";
  const { from, peakFrom, peakUntil, until } = window;
  if (until !== undefined && currentYear > until) return "past";
  if (from !== undefined && currentYear < from) return "wait";
  if (until !== undefined && currentYear >= until) return "drinkSoon";
  if (peakUntil !== undefined && currentYear > peakUntil) return "drinkSoon";
  if (peakFrom !== undefined && currentYear >= peakFrom) return "peak";
  if (peakFrom !== undefined && currentYear < peakFrom) return from !== undefined ? "ready" : "wait";
  return "ready";
}

/** Stages that mean "open one soon": the order lists the most urgent first. */
export const STAGE_ORDER: WineStage[] = ["past", "drinkSoon", "peak", "ready", "wait", "unknown"];

export type CellarSummary = {
  bottles: number;
  references: number;
  value: number;
  /** Share of bottles whose value comes from a price the person entered or paid. */
  valuedBottles: number;
  stages: Record<WineStage, number>;
};

/** Best known price of one bottle: the latest estimate, otherwise the purchase price. */
export function bottleValue(wine: Wine): number | undefined {
  return wine.value?.amount ?? wine.purchasePrice;
}

export function cellarSummary(wines: Wine[], currentYear = new Date().getFullYear()): CellarSummary {
  const stages: Record<WineStage, number> = { unknown: 0, wait: 0, ready: 0, peak: 0, drinkSoon: 0, past: 0 };
  let bottles = 0, value = 0, valuedBottles = 0, references = 0;
  for (const wine of wines) {
    if (wine.quantity <= 0) continue;
    references += 1;
    bottles += wine.quantity;
    stages[wineStage(wine, currentYear)] += wine.quantity;
    const price = bottleValue(wine);
    if (price !== undefined) {
      value += price * wine.quantity;
      valuedBottles += wine.quantity;
    }
  }
  return { bottles, references, value: Math.round(value * 100) / 100, valuedBottles, stages };
}

/** Bottles to open first: past or late ones, then those at their peak, oldest vintage first. */
export function winesToOpen(wines: Wine[], currentYear = new Date().getFullYear(), limit = 10): Wine[] {
  const rank = (wine: Wine) => STAGE_ORDER.indexOf(wineStage(wine, currentYear));
  return wines
    .filter((wine) => wine.quantity > 0 && ["past", "drinkSoon", "peak"].includes(wineStage(wine, currentYear)))
    .sort((a, b) => rank(a) - rank(b) || (a.vintage ?? 9999) - (b.vintage ?? 9999) || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export const newCellarId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

/** Fills what the catalogue knows (region, grapes, window) without overwriting what the person typed. */
export function completeDraft(draft: WineDraft): WineDraft {
  const appellation = appellationById(draft.appellationId) ??
    findAppellation([draft.appellation, draft.name].filter(Boolean).join(" "));
  if (!appellation) {
    return draft.window || !draft.vintage ? draft : { ...draft, window: estimateWindow(draft.color, draft.vintage) };
  }
  const color = appellation.colors[draft.color] ? draft.color : (Object.keys(appellation.colors)[0] as WineColor);
  const colorKnown = Boolean(appellation.colors[draft.color]);
  return {
    ...draft,
    appellationId: appellation.id,
    appellation: draft.appellation || appellation.name,
    region: draft.region || appellation.region,
    country: draft.country || appellation.country,
    color: colorKnown ? draft.color : color,
    grapes: draft.grapes?.length ? draft.grapes : appellation.grapes[colorKnown ? draft.color : color],
    window: draft.window ?? estimateWindow(colorKnown ? draft.color : color, draft.vintage, appellation),
  };
}

/** Name shown in lists: "Chablis Premier Cru 2021" or the producer's cuvée. */
export function wineTitle(wine: Pick<Wine, "name" | "vintage">): string {
  return wine.vintage && !wine.name.includes(String(wine.vintage)) ? `${wine.name} ${wine.vintage}` : wine.name;
}

/** Same wine already in the cellar (same name, vintage and size), to add bottles instead of a duplicate. */
export function findSameWine(wines: Wine[], draft: Pick<Wine, "name" | "vintage" | "size" | "producer">): Wine | undefined {
  const key = (wine: Pick<Wine, "name" | "vintage" | "size" | "producer">) =>
    [wine.name, wine.producer ?? "", wine.vintage ?? "", wine.size ?? 75].join("|").toLowerCase().replace(/\s+/g, " ").trim();
  const wanted = key(draft);
  return wines.find((wine) => key(wine) === wanted);
}

export type CellarData = { wines: Wine[]; moves: WineMove[] };

/** Adds bottles: merges with an identical wine or creates it, and writes the cellar book. */
export function addWine(cellar: CellarData, draft: WineDraft, reason: WineMoveReason = "purchase", date = today()): { cellar: CellarData; wineId: string } {
  const completed = completeDraft(draft);
  const quantity = Math.max(1, Math.round(completed.quantity ?? 1));
  const { uncertain: _uncertain, quantity: _quantity, ...fields } = completed;
  const existing = findSameWine(cellar.wines, { ...fields });
  const wineId = existing?.id ?? newCellarId();
  const wines = existing
    ? cellar.wines.map((wine) =>
        wine.id === existing.id
          ? { ...wine, quantity: wine.quantity + quantity, purchasePrice: fields.purchasePrice ?? wine.purchasePrice }
          : wine,
      )
    : [...cellar.wines, { ...fields, id: wineId, quantity, addedAt: date } as Wine];
  const move: WineMove = {
    id: newCellarId(),
    wineId,
    date,
    delta: quantity,
    reason,
    ...(fields.purchasePrice !== undefined ? { price: fields.purchasePrice } : {}),
  };
  return { cellar: { wines, moves: [...cellar.moves, move] }, wineId };
}

/** Takes bottles out (opened, given, broken). Never goes below zero. */
export function removeBottles(cellar: CellarData, wineId: string, count: number, reason: WineMoveReason, date = today(), mealId?: string): CellarData {
  const wine = cellar.wines.find((row) => row.id === wineId);
  if (!wine || count <= 0) return cellar;
  const taken = Math.min(wine.quantity, Math.round(count));
  if (!taken) return cellar;
  return {
    wines: cellar.wines.map((row) => (row.id === wineId ? { ...row, quantity: row.quantity - taken } : row)),
    moves: [...cellar.moves, { id: newCellarId(), wineId, date, delta: -taken, reason, ...(mealId ? { mealId } : {}) }],
  };
}

/** Sets the count after a physical inventory and records the difference. */
export function correctQuantity(cellar: CellarData, wineId: string, quantity: number, date = today()): CellarData {
  const wine = cellar.wines.find((row) => row.id === wineId);
  const next = Math.max(0, Math.round(quantity));
  if (!wine || wine.quantity === next) return cellar;
  return {
    wines: cellar.wines.map((row) => (row.id === wineId ? { ...row, quantity: next } : row)),
    moves: [...cellar.moves, { id: newCellarId(), wineId, date, delta: next - wine.quantity, reason: "correction" }],
  };
}

export function addTasting(wine: Wine, tasting: Omit<Tasting, "id">): Wine {
  return { ...wine, tastings: [...(wine.tastings ?? []), { ...tasting, id: newCellarId() }] };
}

/** Deletes a wine and its book lines. */
export function deleteWine(cellar: CellarData, wineId: string): CellarData {
  return {
    wines: cellar.wines.filter((wine) => wine.id !== wineId),
    moves: cellar.moves.filter((move) => move.wineId !== wineId),
  };
}

export function wineMoves(cellar: CellarData, wineId?: string, limit = 50): WineMove[] {
  return cellar.moves
    .filter((move) => !wineId || move.wineId === wineId)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
}

/**
 * Bottle counts follow the cellar book. Two phones that each open a bottle
 * add two book lines; recounting from the book after a sync keeps both.
 */
export function reconcileQuantities(wines: Wine[], moves: WineMove[]): Wine[] {
  const totals = new Map<string, number>();
  for (const move of moves) totals.set(move.wineId, (totals.get(move.wineId) ?? 0) + move.delta);
  return wines.map((wine) => {
    const total = totals.get(wine.id);
    if (total === undefined) return wine;
    const quantity = Math.max(0, total);
    return quantity === wine.quantity ? wine : { ...wine, quantity };
  });
}

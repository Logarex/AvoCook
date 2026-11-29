/** Wine cellar: everything the person enters is the reference; catalogues only suggest. */

export const WINE_COLORS = ["red", "white", "rose", "sparkling", "sweet", "fortified"] as const;
export type WineColor = (typeof WINE_COLORS)[number];

/** Where a figure came from, so the screen can say "estimated" honestly. */
export type DataSource = "user" | "catalog" | "barcode" | "label" | "invoice" | "file" | "assistant";

/** Cellaring window as calendar years. Every bound is optional: unknown stays unknown. */
export type DrinkingWindow = {
  /** Pleasant from this year (young but open). */
  from?: number;
  /** Best between peakFrom and peakUntil. */
  peakFrom?: number;
  peakUntil?: number;
  /** Should be drunk by the end of this year. */
  until?: number;
  source: DataSource;
};

export type WineValue = {
  /** Price of one bottle, in the person's currency. */
  amount: number;
  date: string;
  source: DataSource;
};

export type Tasting = {
  id: string;
  date: string;
  /** 0 means not rated. */
  rating: number;
  notes: string;
};

export type Wine = {
  id: string;
  name: string;
  producer?: string;
  /** Catalogue entry id when the appellation was recognised. */
  appellationId?: string;
  appellation?: string;
  region?: string;
  country?: string;
  color: WineColor;
  vintage?: number;
  grapes?: string[];
  /** Bottles currently in the cellar. */
  quantity: number;
  /** Bottle size in centilitres (75 by default). */
  size?: number;
  /** Free text: "Rack A, row 2". */
  location?: string;
  barcode?: string;
  purchasePrice?: number;
  value?: WineValue;
  window?: DrinkingWindow;
  notes?: string;
  tastings?: Tasting[];
  addedAt: string;
};

export const WINE_MOVE_REASONS = ["purchase", "opened", "gift", "lost", "import", "correction"] as const;
export type WineMoveReason = (typeof WINE_MOVE_REASONS)[number];

/** One line of the cellar book: bottles in (positive) or out (negative). */
export type WineMove = {
  id: string;
  wineId: string;
  date: string;
  delta: number;
  reason: WineMoveReason;
  /** Price per bottle for purchases. */
  price?: number;
  /** Meal the bottle was opened for. */
  mealId?: string;
};

export type WineStage = "unknown" | "wait" | "ready" | "peak" | "drinkSoon" | "past";

/** A wine being added: same fields, plus how sure the reader was of each. */
export type WineDraft = Omit<Wine, "id" | "addedAt" | "quantity"> & {
  quantity?: number;
  /** Fields that came from a scan and must be confirmed. */
  uncertain?: (keyof Wine)[];
};

export type CellarImportMode = "label" | "barcode" | "invoice" | "file";

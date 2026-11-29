import { addWine, correctQuantity, wineTitle, type CellarData } from "../cellar/cellar";
import { foldAppellation } from "../cellar/appellations";
import type { Wine } from "../cellar/types";
import { wineDraftFromText } from "../cellar/wineText";
import { PantryError, type PantryClient, type PantryInventoryItem } from "./pantryClient";

/**
 * The cellar as one Nextcloud Pantry inventory, so the household sees the
 * bottles in Pantry too. One Pantry item per wine: its name ("Chablis Premier
 * Cru 2021") and its bottle count. Vintages, windows, prices and tastings stay
 * in AvoCook (and in My kitchen sync): Pantry has no place for them.
 *
 * Counts merge three ways with the last synced value: a change on one side
 * wins, a change on both sides keeps this phone's count. Every change made
 * from Pantry is written in the cellar book as a count.
 */
export type CellarPantryLink = { itemId: number; quantity: number; name: string };
export type CellarPantryBase = Record<string, CellarPantryLink>;
export type CellarPantryApi = Pick<PantryClient, "inventoryItems" | "addInventoryItem" | "updateInventoryItem" | "deleteInventoryItem">;
export type CellarPantryResult = { cellar: CellarData; base: CellarPantryBase; pushed: number; pulled: number; rejected: number };

/** "6", "6 bouteilles", "6 bottles" → 6; anything unreadable → undefined. */
export function bottlesFromPantry(quantity: string | null | undefined): number | undefined {
  const match = /^\s*(\d{1,6})/.exec(quantity ?? "");
  return match ? Number(match[1]) : undefined;
}

const key = (name: string) => foldAppellation(name);

export function isCellarPantryBase(value: unknown): value is CellarPantryBase {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.values(value).every(
    (link) =>
      link && typeof link === "object" &&
      Number.isSafeInteger((link as CellarPantryLink).itemId) &&
      Number.isInteger((link as CellarPantryLink).quantity) &&
      typeof (link as CellarPantryLink).name === "string",
  );
}

async function guarded<T>(task: () => Promise<T>): Promise<T | null> {
  try {
    return await task();
  } catch (error) {
    // Read-only inventory or item removed meanwhile: keep the server's version.
    if (error instanceof PantryError && ["forbidden", "unavailable", "invalid"].includes(error.code)) return null;
    throw error;
  }
}

export async function syncCellarWithPantry(
  api: CellarPantryApi,
  houseId: number,
  listId: number,
  cellar: CellarData,
  base: CellarPantryBase | null,
  canEdit = true,
  today = new Date().toISOString().slice(0, 10),
): Promise<CellarPantryResult> {
  const remote = new Map<number, PantryInventoryItem>();
  for (const item of await api.inventoryItems(houseId, listId)) remote.set(item.id, item);
  const prior = base ?? {};
  let current = cellar;
  const next: CellarPantryBase = {};
  const claimed = new Set<number>();
  let pushed = 0, pulled = 0, rejected = 0;

  const setLocal = (wineId: string, quantity: number) => {
    const before = current;
    current = correctQuantity(current, wineId, quantity, today);
    if (current !== before) pulled += 1;
  };

  // 1. Wines already linked to a Pantry item.
  for (const [wineId, link] of Object.entries(prior)) {
    const wine = current.wines.find((row) => row.id === wineId);
    const item = remote.get(link.itemId);
    if (!wine) {
      // Deleted in AvoCook: remove it from Pantry too.
      if (item && canEdit && (await guarded(() => api.deleteInventoryItem(houseId, listId, item.id))) !== null) pushed += 1;
      continue;
    }
    if (!item) {
      // Removed in Pantry: the bottles are gone for the household.
      if (wine.quantity > 0) setLocal(wineId, 0);
      continue;
    }
    claimed.add(item.id);
    const remoteCount = bottlesFromPantry(item.quantity) ?? link.quantity;
    const localChanged = wine.quantity !== link.quantity;
    const remoteChanged = remoteCount !== link.quantity;
    const name = wineTitle(wine);
    let quantity = wine.quantity;
    if (remoteChanged && !localChanged) {
      setLocal(wineId, remoteCount);
      quantity = remoteCount;
    } else if ((localChanged || name !== item.name.trim()) && canEdit) {
      const updated = await guarded(() => api.updateInventoryItem(houseId, listId, item.id, { name, quantity: String(wine.quantity) }));
      if (updated) pushed += 1;
      else {
        rejected += 1;
        setLocal(wineId, remoteCount);
        quantity = remoteCount;
      }
    } else if (localChanged && !canEdit) {
      rejected += 1;
      setLocal(wineId, remoteCount);
      quantity = remoteCount;
    }
    next[wineId] = { itemId: item.id, quantity, name };
  }

  // 2. Wines not linked yet: match an existing Pantry item by name, or create one.
  const byName = new Map<string, PantryInventoryItem>();
  for (const item of remote.values()) if (!claimed.has(item.id)) byName.set(key(item.name), item);
  for (const wine of current.wines) {
    if (next[wine.id] || prior[wine.id]) continue;
    const name = wineTitle(wine);
    const match = byName.get(key(name));
    if (match) {
      claimed.add(match.id);
      byName.delete(key(name));
      const remoteCount = bottlesFromPantry(match.quantity) ?? wine.quantity;
      // First link: the larger count wins, so no bottle is lost on either side.
      const quantity = Math.max(remoteCount, wine.quantity);
      if (quantity !== wine.quantity) setLocal(wine.id, quantity);
      if (quantity !== remoteCount && canEdit && (await guarded(() => api.updateInventoryItem(houseId, listId, match.id, { quantity: String(quantity) })))) pushed += 1;
      next[wine.id] = { itemId: match.id, quantity, name };
      continue;
    }
    if (wine.quantity <= 0 || !canEdit) continue;
    const created = await guarded(() =>
      api.addInventoryItem(houseId, listId, { name, quantity: String(wine.quantity), ...(wine.barcode ? { barcode: wine.barcode } : {}) }),
    );
    if (!created) {
      rejected += 1;
      continue;
    }
    pushed += 1;
    claimed.add(created.id);
    next[wine.id] = { itemId: created.id, quantity: wine.quantity, name };
  }

  // 3. Bottles added in Pantry: new wines in the cellar, recognised like a label.
  for (const item of remote.values()) {
    if (claimed.has(item.id) || Object.values(prior).some((link) => link.itemId === item.id)) continue;
    const quantity = bottlesFromPantry(item.quantity) ?? 1;
    if (quantity <= 0) continue;
    const draft = wineDraftFromText([item.name], "file") ?? { name: item.name.trim().slice(0, 200), color: "red" as const };
    const { uncertain: _uncertain, ...fields } = draft;
    const result = addWine(current, { ...fields, quantity, ...(item.barcode && /^\d{8,14}$/.test(item.barcode) ? { barcode: item.barcode } : {}) }, "import", today);
    current = result.cellar;
    const wine = current.wines.find((row) => row.id === result.wineId) as Wine;
    next[result.wineId] = { itemId: item.id, quantity: wine.quantity, name: item.name.trim() };
    pulled += 1;
  }

  return { cellar: current, base: next, pushed, pulled, rejected };
}

/** Puts the bottles counted during a round back into the latest cellar, keeping edits made meanwhile. */
export function applyCellarSync(sent: CellarData, current: CellarData, result: CellarData): CellarData {
  const sentMoves = new Set(sent.moves.map((move) => move.id));
  const added = result.moves.filter((move) => !sentMoves.has(move.id));
  const sentWines = new Set(sent.wines.map((wine) => wine.id));
  const newWines = result.wines.filter((wine) => !sentWines.has(wine.id) && !current.wines.some((row) => row.id === wine.id));
  const moves = [...current.moves, ...added.filter((move) => !current.moves.some((row) => row.id === move.id))];
  const totals = new Map<string, number>();
  for (const move of moves) totals.set(move.wineId, (totals.get(move.wineId) ?? 0) + move.delta);
  const wines = [...current.wines, ...newWines].map((wine) => {
    const total = totals.get(wine.id);
    return total === undefined ? wine : { ...wine, quantity: Math.max(0, total) };
  });
  return { wines, moves };
}


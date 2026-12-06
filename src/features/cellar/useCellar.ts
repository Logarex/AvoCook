import { useCallback, useEffect, useMemo, useState } from "react";
import { useKitchen } from "../kitchen/KitchenProvider";
import type { KitchenData } from "../kitchen/kitchen";
import { reinstallStorage } from "../storage/reinstallStorage";
import {
  addTasting,
  addWine,
  correctQuantity,
  deleteWine,
  removeBottles,
  type CellarData,
} from "./cellar";
import { DEFAULT_SOMMELIER_CONTEXT, type SommelierContextOptions } from "./sommelier";
import type { Tasting, Wine, WineDraft, WineMoveReason } from "./types";

const cellarOf = (data: KitchenData): CellarData => ({ wines: data.wines ?? [], moves: data.wineMoves ?? [] });
const withCellar = (data: KitchenData, cellar: CellarData): KitchenData => ({ ...data, wines: cellar.wines, wineMoves: cellar.moves });

/** The cellar inside My kitchen: saved on the phone, backed up and synced with it. */
export function useCellar() {
  const kitchen = useKitchen();
  const { update } = kitchen;
  const wines = useMemo(() => kitchen.data.wines ?? [], [kitchen.data.wines]);
  const moves = useMemo(() => kitchen.data.wineMoves ?? [], [kitchen.data.wineMoves]);

  const add = useCallback(async (drafts: WineDraft[], reason: WineMoveReason = "purchase") => {
    let ids: string[] = [];
    await update((data) => {
      let cellar = cellarOf(data);
      ids = [];
      for (const draft of drafts) {
        const result = addWine(cellar, draft, reason);
        cellar = result.cellar;
        ids.push(result.wineId);
      }
      return withCellar(data, cellar);
    });
    return ids;
  }, [update]);

  const open = useCallback((wineId: string, count = 1, reason: WineMoveReason = "opened", mealId?: string) =>
    update((data) => withCellar(data, removeBottles(cellarOf(data), wineId, count, reason, undefined, mealId))), [update]);

  const setQuantity = useCallback((wineId: string, quantity: number) =>
    update((data) => withCellar(data, correctQuantity(cellarOf(data), wineId, quantity))), [update]);

  /** Saves edited fields; the bottle count is changed through the cellar book only. */
  const save = useCallback((wine: Wine) =>
    update((data) => ({
      ...data,
      wines: (data.wines ?? []).map((row) => (row.id === wine.id ? { ...wine, quantity: row.quantity } : row)),
    })), [update]);

  const remove = useCallback((wineId: string) =>
    update((data) => withCellar(data, deleteWine(cellarOf(data), wineId))), [update]);

  const taste = useCallback((wineId: string, tasting: Omit<Tasting, "id">) =>
    update((data) => ({
      ...data,
      wines: (data.wines ?? []).map((row) => (row.id === wineId ? addTasting(row, tasting) : row)),
    })), [update]);

  const setRemindersEnabled = useCallback((enabled: boolean) =>
    update((data) => ({ ...data, cellarRemindersEnabled: enabled })), [update]);

  return {
    ready: kitchen.ready,
    error: kitchen.error,
    wines,
    moves,
    remindersEnabled: kitchen.data.cellarRemindersEnabled !== false,
    add,
    open,
    setQuantity,
    save,
    remove,
    taste,
    setRemindersEnabled,
  };
}

const CONTEXT_KEY = "preferences.sommelierContext";

/** What the sommelier may read, chosen by the person and kept on this phone. */
export function useSommelierContext() {
  const [options, setOptions] = useState<SommelierContextOptions>(DEFAULT_SOMMELIER_CONTEXT);
  useEffect(() => {
    void reinstallStorage.getItem(CONTEXT_KEY).then((raw) => {
      if (!raw) return;
      try {
        const value = JSON.parse(raw) as Partial<SommelierContextOptions>;
        setOptions({
          meals: typeof value.meals === "boolean" ? value.meals : DEFAULT_SOMMELIER_CONTEXT.meals,
          notes: typeof value.notes === "boolean" ? value.notes : DEFAULT_SOMMELIER_CONTEXT.notes,
          prices: typeof value.prices === "boolean" ? value.prices : DEFAULT_SOMMELIER_CONTEXT.prices,
        });
      } catch {
        // A damaged value falls back to the private defaults.
      }
    }).catch(() => undefined);
  }, []);
  const change = useCallback((next: SommelierContextOptions) => {
    setOptions(next);
    void reinstallStorage.setItem(CONTEXT_KEY, JSON.stringify(next)).catch(() => undefined);
  }, []);
  return [options, change] as const;
}

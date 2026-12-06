import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { AppState } from "react-native";
import { useAuth } from "../auth/AuthProvider";
import type { KitchenData } from "../kitchen/kitchen";
import { PantryClient, PantryError, isPantryHouse, type PantryErrorCode } from "./pantryClient";
import {
  applyInventorySync,
  inventoryLocations,
  syncInventory,
  type InventoryBase,
  type InventoryConfig,
  type OutOfStockItem,
} from "./inventorySync";
import { applyCellarSync, isCellarPantryBase, syncCellarWithPantry, type CellarPantryBase } from "./cellarPantrySync";

const storageKey = (account: string) => `inventory.pantry.v1:${encodeURIComponent(account)}`;
const DEBOUNCE_MS = 1500;
const POLL_MS = 30_000;

type Saved = { config: InventoryConfig; base: InventoryBase | null; out: OutOfStockItem[]; lastSync: string | null; cellarBase?: CellarPantryBase | null };

export type PantryInventoryState = {
  account: string;
  /** Loaded from storage for the current account. */
  loaded: boolean;
  config: InventoryConfig | null;
  syncing: boolean;
  lastSync: string | null;
  error: PantryErrorCode | null;
  /** Changes Pantry refused during the last round (read-only inventory…). */
  rejected: number;
  out: OutOfStockItem[];
};

let state: PantryInventoryState = { account: "", loaded: false, config: null, syncing: false, lastSync: null, error: null, rejected: 0, out: [] };
const listeners = new Set<() => void>();
let requestSync: (() => Promise<void>) | null = null;
let focusCount = 0;
/** The stock a round just wrote, so writing it does not schedule another round. */
let syncedSignature = "";
const focusListeners = new Set<() => void>();

function publish(patch: Partial<PantryInventoryState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

function validTarget(value: unknown) {
  if (!value || typeof value !== "object") return false;
  const target = value as Record<string, unknown>;
  return typeof target.id === "number" && Number.isSafeInteger(target.id) && target.id > 0 &&
    typeof target.name === "string" && typeof target.canEdit === "boolean";
}
export function parseSavedInventory(raw: string | null): Saved | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Saved;
    if (!value?.config || !isPantryHouse(value.config.house) ||
      !inventoryLocations.every((location) => validTarget(value.config.locations?.[location])) ||
      (value.config.cellar !== undefined && !validTarget(value.config.cellar)) ||
      !Array.isArray(value.out) || (value.base !== null && typeof value.base !== "object")) return null;
    return {
      config: value.config,
      base: value.base,
      out: value.out,
      lastSync: typeof value.lastSync === "string" ? value.lastSync : null,
      cellarBase: isCellarPantryBase(value.cellarBase) ? value.cellarBase : null,
    };
  } catch {
    return null;
  }
}
async function load(account: string) {
  return parseSavedInventory(await AsyncStorage.getItem(storageKey(account)));
}
async function save(account: string, saved: Saved) {
  await AsyncStorage.setItem(storageKey(account), JSON.stringify(saved));
}

export function usePantryInventoryState() {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
export function isPantryInventoryActive(account: string) {
  return state.account === account && Boolean(state.config);
}

/** Turns on Pantry sync with the chosen inventories; the first round merges both sides by product name. */
export async function enablePantryInventory(account: string, config: InventoryConfig) {
  const previous = await load(account);
  // Changing house starts a fresh merge; changing inventories in the same house keeps the links.
  const sameHouse = previous?.config.house.id === config.house.id;
  const sameCellar = sameHouse && previous?.config.cellar?.id === config.cellar?.id;
  await save(account, {
    config,
    base: sameHouse ? previous.base : null,
    out: sameHouse ? previous.out : [],
    lastSync: sameHouse ? previous.lastSync : null,
    cellarBase: sameCellar ? (previous?.cellarBase ?? null) : null,
  });
  if (state.account === account) publish({ config, error: null, rejected: 0, ...(sameHouse ? {} : { out: [], lastSync: null }) });
  await requestSync?.();
}

/** Stops the sync. Products stay on this device as a local inventory; nothing is removed from Pantry. */
export async function disablePantryInventory(account: string, update: (change: (data: KitchenData) => KitchenData) => Promise<void>) {
  await AsyncStorage.removeItem(storageKey(account));
  if (state.account === account) publish({ config: null, out: [], lastSync: null, error: null, rejected: 0, syncing: false });
  await update((data) => ({ ...data, stock: data.stock.map(({ pantry: _pantry, ...item }) => item) }));
}

/** An inventory whose name says it holds wine, in any of the app languages. */
export function findCellarInventory<T extends { name: string }>(inventories: T[]): T | undefined {
  return inventories.find((inventory) => /\b(cave|cellar|keller|bodega|cantina|kælder|vinkælder|wine|vin|vino|wein)\b/i.test(inventory.name));
}

/**
 * Shares the cellar through the household's Pantry, or stops sharing it.
 * Uses an inventory already named like a cellar, or creates one.
 */
export async function setCellarInPantry(
  account: string,
  credentials: ConstructorParameters<typeof PantryClient>[0],
  enabled: boolean,
  name: string,
) {
  const saved = await load(account);
  if (!saved) throw new PantryError("invalid");
  if (!enabled) {
    const { cellar: _cellar, ...config } = saved.config;
    await enablePantryInventory(account, config);
    return;
  }
  const client = new PantryClient(credentials);
  try {
    const inventories = await client.inventories(saved.config.house.id);
    const existing = findCellarInventory(inventories);
    const inventory = existing ?? (await client.createInventory(saved.config.house.id, name));
    await enablePantryInventory(account, {
      ...saved.config,
      cellar: { id: inventory.id, name: inventory.name, canEdit: inventory.canEdit !== false },
    });
  } finally {
    client.dispose();
  }
}

export function syncInventoryNow() {
  return requestSync?.() ?? Promise.resolve();
}

/** Keeps the inventory fresh while it is on screen. */
export function useInventoryFocus(active: boolean) {
  useEffect(() => {
    if (!active) return;
    focusCount++;
    focusListeners.forEach((listener) => listener());
    return () => {
      focusCount--;
      focusListeners.forEach((listener) => listener());
    };
  }, [active]);
}

/** Removes a used-up product from Pantry for the whole household (it goes to the Pantry trash). */
export async function deleteOutOfStock(credentials: ConstructorParameters<typeof PantryClient>[0], account: string, item: OutOfStockItem) {
  const saved = await load(account);
  if (!saved) return;
  const client = new PantryClient(credentials);
  try {
    await client.deleteInventoryItem(saved.config.house.id, item.listId, item.itemId);
  } catch (error) {
    if (!(error instanceof PantryError && error.code === "unavailable")) throw error;
  } finally {
    client.dispose();
  }
  const base = { ...(saved.base ?? {}) };
  delete base[item.itemId];
  const out = saved.out.filter((entry) => entry.itemId !== item.itemId);
  await save(account, { ...saved, base, out });
  if (state.account === account) publish({ out });
}

type Store = {
  account: string;
  ready: boolean;
  data: KitchenData;
  update: (change: (data: KitchenData) => KitchenData) => Promise<void>;
};

/**
 * What a sync sends: the stock and, when the cellar is shared, each wine's
 * name and count (so a renamed wine or a corrected count is sent too).
 */
function inventorySignature(data: KitchenData, cellar: boolean) {
  const wines = cellar ? (data.wines ?? []).map((wine) => [wine.id, wine.name, wine.vintage ?? "", wine.quantity]) : [];
  return JSON.stringify([data.stock, wines]);
}

/** Two-way sync between My kitchen's inventory and the chosen Nextcloud Pantry inventories. */
export function usePantryInventorySync(store: Store) {
  const { credentials, isLocalMode } = useAuth();
  const latest = useRef(store);
  latest.current = store;
  const { account, ready, data } = store;
  const inventoryState = usePantryInventoryState();
  const config = inventoryState.account === account && inventoryState.loaded ? inventoryState.config : null;
  const available = Boolean(credentials) && !isLocalMode && ready && !["loading", "signed-out", "local"].includes(account);

  useEffect(() => {
    let current = true;
    publish({ account, loaded: false, config: null, syncing: false, lastSync: null, error: null, rejected: 0, out: [] });
    void load(account)
      .then((saved) => {
        if (current) publish({ loaded: true, config: saved?.config ?? null, out: saved?.out ?? [], lastSync: saved?.lastSync ?? null });
      })
      .catch(() => {
        if (current) publish({ loaded: true });
      });
    return () => {
      current = false;
    };
  }, [account]);

  useEffect(() => {
    if (!available || !config || !credentials) {
      requestSync = null;
      return;
    }
    const client = new PantryClient(credentials);
    let running: Promise<void> | null = null;
    let again = false;
    let disposed = false;
    const run = (): Promise<void> => {
      if (disposed) return Promise.resolve();
      if (running) {
        again = true;
        return running;
      }
      running = (async () => {
        publish({ syncing: true });
        try {
          const saved = await load(account);
          if (!saved || disposed) return;
          const sent = latest.current.data.stock;
          const result = await syncInventory(client, saved.config, sent, saved.base);
          // Stopped, or switched to another household, while the round ran: drop its result.
          const now = await load(account);
          if (disposed || !now || JSON.stringify(now.config) !== JSON.stringify(saved.config)) return;
          await latest.current.update((current) => {
            if (disposed) return current;
            const stock = applyInventorySync(sent, current.stock, result.stock);
            return JSON.stringify(stock) === JSON.stringify(current.stock) ? current : { ...current, stock };
          });
          // The cellar, when it has its own Pantry inventory.
          let cellarBase = now.cellarBase ?? null;
          let cellarRejected = 0;
          if (now.config.cellar && !disposed) {
            const data = latest.current.data;
            const sentCellar = { wines: data.wines ?? [], moves: data.wineMoves ?? [] };
            const cellarResult = await syncCellarWithPantry(client, now.config.house.id, now.config.cellar.id, sentCellar, cellarBase, now.config.cellar.canEdit);
            if (disposed) return;
            await latest.current.update((current) => {
              if (disposed) return current;
              const merged = applyCellarSync(sentCellar, { wines: current.wines ?? [], moves: current.wineMoves ?? [] }, cellarResult.cellar);
              return JSON.stringify(merged) === JSON.stringify({ wines: current.wines ?? [], moves: current.wineMoves ?? [] })
                ? current
                : { ...current, wines: merged.wines, wineMoves: merged.moves };
            });
            cellarBase = cellarResult.base;
            cellarRejected = cellarResult.rejected;
          }
          syncedSignature = inventorySignature(latest.current.data, Boolean(now.config.cellar));
          const lastSync = new Date().toISOString();
          // Keep a configuration changed while the round ran.
          const latestSaved = await load(account);
          if (disposed || !latestSaved || JSON.stringify(latestSaved.config) !== JSON.stringify(saved.config)) return;
          await save(account, { config: latestSaved.config, base: result.base, out: result.out, lastSync, cellarBase: latestSaved.config.cellar ? cellarBase : null });
          publish({ lastSync, out: result.out, error: null, rejected: result.rejected + cellarRejected });
        } catch (error) {
          if (disposed) return;
          console.warn("[PantryInventory] Sync failed", error instanceof PantryError ? error.code : error);
          publish({ error: error instanceof PantryError ? error.code : "server" });
        } finally {
          if (!disposed) publish({ syncing: false });
          running = null;
        }
        if (again && !disposed) {
          again = false;
          await run();
        }
      })();
      return running;
    };
    requestSync = run;
    void run();
    let timer: ReturnType<typeof setInterval> | null = null;
    const schedule = () => {
      if (timer) clearInterval(timer);
      timer = focusCount > 0 && AppState.currentState === "active" ? setInterval(() => void run(), POLL_MS) : null;
    };
    focusListeners.add(schedule);
    schedule();
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") void run();
      schedule();
    });
    return () => {
      disposed = true;
      subscription.remove();
      focusListeners.delete(schedule);
      if (timer) clearInterval(timer);
      client.dispose();
      requestSync = null;
    };
  }, [available, config, credentials, account]);

  // Local edits are sent shortly after they are made.
  const signature = available && config ? inventorySignature(data, Boolean(config.cellar)) : "";
  const first = useRef(true);
  useEffect(() => {
    if (!signature) {
      first.current = true;
      return;
    }
    if (first.current) {
      first.current = false;
      return;
    }
    if (signature === syncedSignature) return;
    const timer = setTimeout(() => void requestSync?.(), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [signature]);
}

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AppState } from "react-native";
import { useAuth } from "../auth/AuthProvider";
import type { KitchenData } from "./kitchen";
import { getMealPlanState, subscribeMealPlan } from "./mealPlanState";
import { usePantryInventoryState } from "../pantry/usePantryInventory";
import {
  applySyncedKitchen,
  mergeSyncedKitchen,
  syncedPart,
  syncKitchenWithRemote,
  type SyncedKitchen,
} from "./kitchenSync";

const enabledKey = (account: string) => `kitchen.sync.enabled.v1:${encodeURIComponent(account)}`;
const baseKey = (account: string) => `kitchen.sync.base.v1:${encodeURIComponent(account)}`;
const statusKey = (account: string) => `kitchen.sync.status.v1:${encodeURIComponent(account)}`;
const DEBOUNCE_MS = 4000;

export type KitchenSyncState = {
  account: string;
  enabled: boolean;
  syncing: boolean;
  lastSync: string | null;
  failed: boolean;
};

let state: KitchenSyncState = { account: "", enabled: false, syncing: false, lastSync: null, failed: false };
const listeners = new Set<() => void>();
let requestSync: (() => void) | null = null;
function publish(patch: Partial<KitchenSyncState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function useKitchenSyncState() {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

export async function setKitchenSyncEnabled(account: string, enabled: boolean) {
  await AsyncStorage.setItem(enabledKey(account), enabled ? "true" : "false");
  if (!enabled) await AsyncStorage.removeItem(baseKey(account));
  if (state.account === account) publish({ enabled, failed: false, ...(!enabled ? { syncing: false } : {}) });
  if (enabled && state.account === account) requestSync?.();
}

export function syncKitchenNow() {
  requestSync?.();
}

type Store = {
  account: string;
  ready: boolean;
  data: KitchenData;
  update: (change: (data: KitchenData) => KitchenData) => Promise<void>;
};

/** Keeps My kitchen in a JSON file next to the Nextcloud Cookbook recipes. */
export function useKitchenSync(store: Store) {
  const { getClient, isLocalMode } = useAuth();
  const client = isLocalMode ? null : getClient();
  const [enabled, setEnabled] = useState(false);
  const [loadedAccount, setLoadedAccount] = useState<string | null>(null);
  const latest = useRef(store);
  latest.current = store;
  const { account, ready, data } = store;
  const plan = useSyncExternalStore(subscribeMealPlan, getMealPlanState, getMealPlanState);
  const separateMeals = plan.account === account && plan.config !== null && plan.config.mode !== "personal";
  // With Pantry inventory sync on, Pantry owns the stock: My kitchen sync leaves it out on both sides.
  const inventory = usePantryInventoryState();
  const pantryStock = inventory.account === account && Boolean(inventory.config);
  const pantryCellar = inventory.account === account && Boolean(inventory.config?.cellar);
  // Wait for Pantry's configuration before deciding which service owns the stock.
  const available = Boolean(client) && ready && loadedAccount === account &&
    plan.account === account && plan.loaded &&
    inventory.account === account && inventory.loaded &&
    !["loading", "signed-out", "local"].includes(account);

  useEffect(() => {
    let current = true;
    setEnabled(false);
    publish({ account, enabled: false, syncing: false, failed: false, lastSync: null });
    void Promise.all([AsyncStorage.getItem(enabledKey(account)), AsyncStorage.getItem(statusKey(account))])
      .then(([flag, lastSync]) => {
        if (!current) return;
        setEnabled(flag === "true");
        setLoadedAccount(account);
        publish({ enabled: flag === "true", lastSync });
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [account]);

  useEffect(() => {
    if (!available || !enabled || !client) {
      requestSync = null;
      return;
    }
    let disposed = false;
    let running: Promise<void> | null = null;
    let again = false;
    const run = (): Promise<void> => {
      if (disposed) return Promise.resolve();
      if (running) {
        again = true;
        return running;
      }
      const operation = (async () => {
        publish({ syncing: true });
        try {
          const snapshot = latest.current.data;
          const rawBase = await AsyncStorage.getItem(baseKey(account));
          if (disposed) return;
          const base = rawBase ? (JSON.parse(rawBase) as SyncedKitchen) : null;
          // Pantry-owned fields stay unchanged in the file; only Pantry can update them locally.
          const maskPantry = (part: SyncedKitchen): SyncedKitchen => ({
            ...part,
            ...(separateMeals ? { meals: base?.meals ?? [] } : {}),
            ...(pantryStock ? { stock: base?.stock ?? [] } : {}),
            ...(pantryCellar ? { wines: base?.wines ?? [], wineMoves: base?.wineMoves ?? [] } : {}),
          });
          const sent = maskPantry(syncedPart(snapshot));
          const { merged } = await syncKitchenWithRemote(client, sent, base);
          if (disposed || latest.current.account !== account) return;
          // Edits made while the request was running are merged on top instead of being lost.
          await latest.current.update((current) => {
            if (disposed) return current;
            const mine = maskPantry(syncedPart(current));
            const combined = mergeSyncedKitchen(sent, mine, merged);
            const next = {
              ...combined,
              ...(separateMeals ? { meals: current.meals } : {}),
              ...(pantryStock ? { stock: current.stock } : {}),
              ...(pantryCellar ? { wines: current.wines, wineMoves: current.wineMoves } : {}),
            };
            return JSON.stringify(next) === JSON.stringify(syncedPart(current))
              ? current
              : applySyncedKitchen(current, next);
          });
          if (disposed) return;
          await AsyncStorage.setItem(baseKey(account), JSON.stringify(merged));
          const lastSync = new Date().toISOString();
          await AsyncStorage.setItem(statusKey(account), lastSync);
          if (!disposed) publish({ lastSync, failed: false });
        } catch (error) {
          if (disposed) return;
          console.warn("[KitchenSync] Sync failed", error);
          publish({ failed: true });
        } finally {
          if (!disposed) publish({ syncing: false });
          running = null;
        }
        if (again && !disposed) {
          again = false;
          await run();
        }
      })();
      running = operation;
      return operation;
    };
    requestSync = () => void run();
    void run();
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") void run();
    });
    return () => {
      disposed = true;
      subscription.remove();
      requestSync = null;
    };
  }, [available, enabled, client, account, pantryStock, pantryCellar, separateMeals]);

  useEffect(() => {
    const listener = () => setEnabled(state.account === account && state.enabled);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, [account]);

  const signature = available && enabled
    ? JSON.stringify({ ...syncedPart(data), ...(separateMeals ? { meals: [] } : {}), ...(pantryStock ? { stock: [] } : {}), ...(pantryCellar ? { wines: [], wineMoves: [] } : {}) })
    : "";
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
    const timer = setTimeout(() => requestSync?.(), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [signature]);
}

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { AppState } from "react-native";
import { useAuth } from "../auth/AuthProvider";
import { useRecipes } from "../recipes/RecipesProvider";
import type { KitchenData } from "./kitchen";
import { applySharedMeals, mealPlanPath, mergeMeals, parseMealPlanConfig, readMealPlan, shareMeals, syncMealPlan, type MealPlanConfig, type MealPlanDocument, type SharedMeal } from "./mealPlanSync";
import { getMealPlanState, initialMealPlanState, publishMealPlan, subscribeMealPlan } from "./mealPlanState";

export const planConfigKey = (account: string) => `meal-plan.config.v1:${encodeURIComponent(account)}`;
const savedKey = (account: string, folder: string) => `meal-plan.base.v1:${encodeURIComponent(account)}:${encodeURIComponent(folder)}`;
const backupKey = (account: string) => `meal-plan.backup.v1:${encodeURIComponent(account)}`;
let syncNow: (() => void) | null = null;
export const syncMealPlanNow = () => syncNow?.();
export const useMealPlanState = () => useSyncExternalStore(subscribeMealPlan, getMealPlanState, getMealPlanState);
export const hasPreviousMealPlan = async (account: string) => await AsyncStorage.getItem(backupKey(account)) !== null;

export async function setMealPlanMode(account: string, config: MealPlanConfig) {
  await AsyncStorage.setItem(planConfigKey(account), JSON.stringify(config));
  if (getMealPlanState().account === account) publishMealPlan({ config, failed: false, lastSync: null, readOnly: false, people: [], completeAccess: false, syncing: false });
}

type Store = { account: string; ready: boolean; data: KitchenData; update: (change: (data: KitchenData) => KitchenData, options?: { remote?: boolean }) => Promise<void> };
type Client = NonNullable<ReturnType<ReturnType<typeof useAuth>["getClient"]>>;

/** Prepare and validate everything before switching the displayed plan. */
export async function connectSharedPlan(store: Store, client: Client, folder: string, create: boolean, recipes: Parameters<typeof shareMeals>[1]) {
  const path = mealPlanPath(folder);
  const normalized = path.slice(0, -"/meal-plan.json".length);
  const version = await client.getJsonWebDavVersioned(path);
  let meals: SharedMeal[];
  if (create) {
    if (version.data !== null) throw new Error("Planning already exists");
    meals = shareMeals(store.data.meals, recipes);
    await client.putJsonWebDav(path, { app: "AvoCook meal plan", schema: 1, meals } satisfies MealPlanDocument, null);
  } else {
    if (version.data === null) throw new Error("Planning not found");
    if (!version.etag || /^W\//i.test(version.etag)) throw new Error("Planning needs a strong ETag");
    meals = readMealPlan(version.data);
  }
  await AsyncStorage.setItem(backupKey(store.account), JSON.stringify(store.data.meals));
  // Suspend the old target before replacing its local data, so it cannot upload
  // the newly selected plan to the old household or to the personal kitchen.
  await setMealPlanMode(store.account, { mode: "local" });
  await store.update((current) => applySharedMeals(current, meals, recipes), { remote: true });
  await AsyncStorage.setItem(savedKey(store.account, normalized), JSON.stringify(meals));
  await setMealPlanMode(store.account, { mode: "shared", folder: normalized });
}

export async function restorePreviousPlan(store: Store) {
  const raw = await AsyncStorage.getItem(backupKey(store.account));
  if (raw === null) throw new Error("No previous planning backup");
  // Validate through the kitchen's normal validator before changing mode.
  const { parseKitchenData } = await import("./kitchen");
  const meals = parseKitchenData({ ...store.data, meals: JSON.parse(raw) }).meals;
  await setMealPlanMode(store.account, { mode: "local" });
  await store.update((current) => ({ ...current, meals }), { remote: true });
}

export function useMealPlanSync(store: Store) {
  const { getClient, isLocalMode } = useAuth();
  const { recipes, loading: recipesLoading } = useRecipes();
  const client = isLocalMode ? null : getClient();
  const state = useMealPlanState();
  const latest = useRef({ store, recipes });
  latest.current = { store, recipes };
  const { account, ready } = store;
  useEffect(() => {
    let active = true;
    publishMealPlan({ ...initialMealPlanState, account });
    void AsyncStorage.getItem(planConfigKey(account)).then((raw) => {
      if (active) publishMealPlan({ loaded: true, config: parseMealPlanConfig(raw) });
    }).catch(() => { if (active) publishMealPlan({ loaded: true, config: { mode: "local" }, failed: true }); });
    return () => { active = false; };
  }, [account]);

  const config = state.account === account && state.loaded ? state.config : null;
  const folder = config?.mode === "shared" ? config.folder : null;
  useEffect(() => {
    if (!client || !ready || recipesLoading || !folder) return;
    let disposed = false;
    let running = false;
    let again = false;
    let base: SharedMeal[] | null = null;
    const active = () => !disposed && latest.current.store.account === account && getMealPlanState().config?.mode === "shared" && (getMealPlanState().config as { folder?: string }).folder === folder;
    const run = async () => {
      if (!active()) return;
      if (running) { again = true; return; }
      running = true;
      publishMealPlan({ syncing: true });
      try {
        const saved = await AsyncStorage.getItem(savedKey(account, folder));
        if (!active()) return;
        base = saved ? readMealPlan({ app: "AvoCook meal plan", schema: 1, meals: JSON.parse(saved) }) : null;
        const sent = shareMeals(latest.current.store.data.meals, latest.current.recipes, base ?? []);
        const merged = await syncMealPlan(client, folder, sent, base);
        if (!active()) return;
        await latest.current.store.update((current) => {
          if (!active()) return current;
          const combined = mergeMeals(sent, shareMeals(current.meals, latest.current.recipes, sent), merged);
          return applySharedMeals(current, combined, latest.current.recipes);
        }, { remote: true });
        if (!active()) return;
        await AsyncStorage.setItem(savedKey(account, folder), JSON.stringify(merged));
        if (active()) publishMealPlan({ lastSync: new Date().toISOString(), failed: false });
        // Access discovery is optional: sync must still work when the server hides
        // other shares, and group membership must not produce a guessed count.
        try {
          const access = await client.getMealPlanAccess(folder);
          const me = await client.getCurrentUser();
          const permission = access.people.find((person) => person.id === me.id);
          if (active()) publishMealPlan({ people: access.people, completeAccess: access.complete,
            ...(permission ? { readOnly: !permission.canEdit } : {}) });
        } catch { /* The folder remains usable without the sharing API. */ }
      } catch (error) {
        console.warn("[MealPlanSync] Synchronization failed", error);
        if (active()) publishMealPlan({ failed: true, ...(error && typeof error === "object" && "status" in error && error.status === 403 ? { readOnly: true } : {}) });
      } finally {
        running = false;
        if (active()) publishMealPlan({ syncing: false });
      }
      if (again && active()) { again = false; void run(); }
    };
    syncNow = () => { void run(); };
    void run();
    const subscription = AppState.addEventListener("change", (next) => { if (next === "active") void run(); });
    const timer = setInterval(() => { if (AppState.currentState === "active") void run(); }, 30000);
    return () => { disposed = true; clearInterval(timer); subscription.remove(); syncNow = null; };
  }, [account, client, folder, ready, recipesLoading]);

  const signature = folder ? JSON.stringify(shareMeals(store.data.meals, recipes)) : "";
  useEffect(() => {
    if (!signature) return;
    const timer = setTimeout(() => syncMealPlanNow(), 4000);
    return () => clearTimeout(timer);
  }, [signature]);
}

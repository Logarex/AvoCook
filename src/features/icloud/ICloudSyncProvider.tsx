import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { useAuth } from "../auth/AuthProvider";
import { useKitchen } from "../kitchen/KitchenProvider";
import { usePreferences } from "../preferences/PreferencesProvider";
import { readCloudCategories, writeCloudCategories } from "../recipes/categoryStore";
import { useRecipes } from "../recipes/RecipesProvider";
import { createRecipeRepository } from "../recipes/recipeRepository";
import { normalizeShoppingListItems } from "../shopping/shoppingList";
import { useShoppingList } from "../shopping/ShoppingListProvider";
import {
  applyCloudKitchen,
  cloudKitchen,
  exchangeCloudLibrary,
  mergeCloudKitchen,
  mergeCloudNames,
  mergeCloudPreferences,
  mergeCloudShopping,
  sameCloudValue,
  type CloudLibrary,
} from "./cloudLibrary";
import { cloudTransport, getCloudNative, hasLocalCloudPhoto, materializeCloudRecipe, prepareCloudRecipes, readCloudBase, saveCloudBase } from "./cloudNative";

const OWNER_KEY = "icloud.owner.v1";
const FOCUS_REFRESH_MS = 60_000;
const LOCAL_DEBOUNCE_MS = 1500;

type SyncStatus = "idle" | "running" | "synced" | "paused" | "account" | "error";
type ICloudContext = {
  available: boolean;
  canUse: boolean;
  enabled: boolean;
  busy: boolean;
  status: SyncStatus;
  lastSync: string | null;
  toggle: () => Promise<void>;
  syncNow: () => Promise<void>;
};
const Context = createContext<ICloudContext | null>(null);
const localRepository = createRecipeRepository("local");

export function ICloudSyncProvider({ children }: { children: ReactNode }) {
  const native = useMemo(getCloudNative, []);
  const auth = useAuth();
  const recipes = useRecipes();
  const kitchen = useKitchen();
  const shopping = useShoppingList();
  const prefs = usePreferences();

  const [owner, setOwner] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<SyncStatus>("idle");
  const [configuring, setConfiguring] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(null);

  const local = auth.hydrated && auth.isLocalMode && kitchen.account === "local";
  const ready = local && recipes.hydrated && !recipes.loading && !recipes.lastError &&
    kitchen.ready && !kitchen.error && prefs.hydrated && !shopping.loading && !shopping.switching;

  const latest = useRef({ local, ready, owner, recipes, kitchen, shopping, prefs });
  latest.current = { local, ready, owner, recipes, kitchen, shopping, prefs };

  const pending = useRef<Promise<void> | null>(null);
  const configuringRef = useRef(false);
  const rerun = useRef(false);
  const photoNames = useRef(new Map<string, string>());
  const cachedBase = useRef<{ account: string; library: CloudLibrary | undefined } | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    if (!native) return () => { mounted.current = false; };
    let active = true;
    void AsyncStorage.getItem(OWNER_KEY)
      .then((stored) => { if (active) setOwner(stored); })
      .catch(() => { if (active) setStatus("error"); })
      .finally(() => { if (active) setLoaded(true); });
    return () => {
      active = false;
      mounted.current = false;
    };
  }, [native]);

  const syncNow = useCallback(function sync(): Promise<void> {
    const start = latest.current;
    if (!native || !start.owner || !start.ready || !mounted.current) return Promise.resolve();
    if (pending.current) {
      rerun.current = true;
      return pending.current;
    }
    const account = start.owner;
    const active = () => mounted.current && latest.current.owner === account && latest.current.local;
    const currentShoppingIsLocal = () => {
      const current = latest.current.shopping;
      return active() && current.mode.kind === "local" && !current.switching && !current.loading;
    };
    setStatus("running");
    let completed = false;
    const work = (async () => {
      try {
        const signedIn = await native.cloudAccount();
        if (!active()) return;
        if (signedIn !== account) {
          setStatus("account");
          return;
        }
        const baseline = cachedBase.current?.account === account
          ? cachedBase.current.library
          : await readCloudBase(account);
        cachedBase.current = { account, library: baseline };
        const [rawRecipes, categories] = await Promise.all([
          localRepository.readCloudRecipes(), readCloudCategories(),
        ]);
        if (!active()) return;
        const captured = latest.current;
        const localLibrary: CloudLibrary = {
          schema: 1,
          recipes: await prepareCloudRecipes(native, account, rawRecipes, baseline, photoNames.current, active),
          ...categories,
          kitchen: cloudKitchen(captured.kitchen.data),
          shopping: captured.shopping.mode.kind === "local" && !captured.shopping.switching
            ? normalizeShoppingListItems(captured.shopping.items) : undefined,
          preferences: {
            shoppingNotifications: captured.prefs.enableShoppingNotifications,
            backupReminders: captured.prefs.enableBackupReminders,
          },
        };
        if (!active()) return;
        if (!currentShoppingIsLocal()) localLibrary.shopping = undefined;
        const synced = await exchangeCloudLibrary(cloudTransport(native, account), baseline, localLibrary, active);
        if (!active()) return;

        const previous = new Map(localLibrary.recipes.map((recipe) => [recipe.id, recipe]));
        const current = new Map(rawRecipes.map((recipe) => [recipe.id, recipe]));
        const incoming = new Map(synced.recipes.map((recipe) => [recipe.id, recipe]));
        const changes = [];
        for (const [id, entry] of incoming) {
          if (!active()) return;
          const before = current.get(id);
          if (!sameCloudValue(previous.get(id), entry) || (entry.photo && before && !hasLocalCloudPhoto(before))) {
            changes.push({ id, before, after: await materializeCloudRecipe(native, account, entry) });
          }
        }
        for (const [id, before] of current) {
          if (id && !incoming.has(id)) changes.push({ id, before });
        }
        if (!active()) return;
        if (changes.length) await localRepository.applyCloudRecipeChanges(changes, active);

        const nowCategories = await readCloudCategories();
        if (!active()) return;
        const mergedCategories = {
          categories: mergeCloudNames(categories.categories, nowCategories.categories, synced.categories),
          hiddenCategories: mergeCloudNames(categories.hiddenCategories, nowCategories.hiddenCategories, synced.hiddenCategories),
          favorites: mergeCloudNames(categories.favorites, nowCategories.favorites, synced.favorites),
        };
        const categoryChanged = !sameCloudValue(nowCategories, mergedCategories);
        if (categoryChanged) await writeCloudCategories(mergedCategories);
        if (!active()) return;
        if (changes.length || categoryChanged) await captured.recipes.reloadCloudLibrary();
        if (!active()) return;

        if (!sameCloudValue(localLibrary.kitchen, synced.kitchen)) {
          await captured.kitchen.update((data) => {
            if (!active()) throw new Error("iCloud synchronization paused");
            const merged = mergeCloudKitchen(localLibrary.kitchen, cloudKitchen(data), synced.kitchen);
            return applyCloudKitchen(data, merged);
          }, { remote: true });
        }
        if (!active()) return;
        let shoppingApplied = false;
        if (synced.shopping && currentShoppingIsLocal()) {
          const items = synced.shopping;
          shoppingApplied = await latest.current.shopping.applyCloudItems(
            (currentItems) => mergeCloudShopping(localLibrary.shopping, normalizeShoppingListItems(currentItems), items),
            currentShoppingIsLocal,
          );
        }
        if (!active()) return;

        const currentPrefs = latest.current.prefs;
        const before = {
          shoppingNotifications: currentPrefs.enableShoppingNotifications,
          backupReminders: currentPrefs.enableBackupReminders,
        };
        const merged = mergeCloudPreferences(localLibrary.preferences, before, synced.preferences);
        if (before.shoppingNotifications !== merged.shoppingNotifications) {
          await currentPrefs.setEnableShoppingNotifications(merged.shoppingNotifications);
        }
        if (!active()) return;
        if (before.backupReminders !== merged.backupReminders) {
          await currentPrefs.setEnableBackupReminders(merged.backupReminders);
        }
        if (!active()) return;
        const nextBase = { ...synced, shopping: shoppingApplied ? synced.shopping : baseline?.shopping };
        if (!sameCloudValue(baseline, nextBase)) await saveCloudBase(native, account, nextBase);
        cachedBase.current = { account, library: nextBase };
        if (!active()) return;
        setLastSync(new Date().toISOString());
        setStatus("synced");
        completed = true;
      } catch {
        if (active()) setStatus("error");
      }
    })();
    pending.current = work;
    void work.finally(() => {
      if (pending.current === work) pending.current = null;
      const again = rerun.current;
      rerun.current = false;
      if (again && completed && AppState.currentState === "active") void sync();
    });
    return work;
  }, [native]);

  const toggle = useCallback(async () => {
    if (!native || !loaded || configuringRef.current) return;
    if (!owner && !latest.current.local) return;
    configuringRef.current = true;
    setConfiguring(true);
    try {
      if (owner) {
        latest.current.owner = null;
        setOwner(null);
        setStatus("idle");
        setLastSync(null);
        try {
          await AsyncStorage.removeItem(OWNER_KEY);
        } catch (error) {
          latest.current.owner = owner;
          setOwner(owner);
          throw error;
        }
      } else {
        const account = await native.cloudAccount();
        if (!latest.current.local || !mounted.current) return;
        await AsyncStorage.setItem(OWNER_KEY, account);
        setOwner(account);
        setStatus("idle");
      }
    } catch {
      setStatus(owner ? "error" : "account");
    } finally {
      configuringRef.current = false;
      setConfiguring(false);
    }
  }, [native, loaded, owner]);

  useEffect(() => {
    if (!owner || !ready || AppState.currentState !== "active") return;
    const timer = setTimeout(() => { void syncNow(); }, LOCAL_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [
    owner, ready, syncNow, recipes.recipes, recipes.customCategories, recipes.favoriteCategories,
    kitchen.data, shopping.items, shopping.mode.kind, prefs.enableShoppingNotifications, prefs.enableBackupReminders,
  ]);

  useEffect(() => {
    if (!owner || !local) return;
    const resume = AppState.addEventListener("change", (state) => {
      if (state === "active") void syncNow();
    });
    const timer = setInterval(() => {
      if (AppState.currentState === "active") void syncNow();
    }, FOCUS_REFRESH_MS);
    return () => {
      clearInterval(timer);
      resume.remove();
    };
  }, [owner, local, syncNow]);

  const effectiveStatus = owner && !local ? "paused" : status;
  const value = useMemo<ICloudContext>(() => ({
    available: Boolean(native),
    canUse: local && loaded,
    enabled: Boolean(owner),
    busy: configuring || effectiveStatus === "running",
    status: effectiveStatus,
    lastSync,
    toggle,
    syncNow,
  }), [native, local, loaded, owner, configuring, effectiveStatus, lastSync, toggle, syncNow]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useICloudSync() {
  return useContext(Context);
}

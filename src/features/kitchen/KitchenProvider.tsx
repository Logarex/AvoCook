import { AppState } from "react-native";
import { useTranslation } from "react-i18next";
import { replaceStockReminders } from "./kitchenNative";
import { stockReminderPlan } from "./stockReminders";
import { cellarReminderPlan } from "../cellar/cellarReminders";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  useState,
} from "react";
import { useAuth } from "../auth/AuthProvider";
import { createKitchenStore } from "./kitchenStore";
import { useAutomaticBackup } from "./useAutomaticBackup";
import { useKitchenSync } from "./useKitchenSync";
import { useMealPlanSync } from "./useMealPlanSync";
import { usePantryInventorySync } from "../pantry/usePantryInventory";
import { AppleSurfaces } from "./AppleSurfaces";

const Context = createContext<ReturnType<typeof createKitchenStore> | null>(
  null,
);
export function KitchenProvider({ children }: { children: React.ReactNode }) {
  const { getClient, isLocalMode, hydrated } = useAuth();
  const account = hydrated
    ? (getClient()?.getAccountKey() ?? (isLocalMode ? "local" : "signed-out"))
    : "loading";
  const store = useMemo(
    () => createKitchenStore(AsyncStorage, account),
    [account],
  );
  useEffect(() => {
    if (hydrated) void store.load().catch(() => undefined);
  }, [store, hydrated]);
  return (
    <Context.Provider value={store}>
      <StockReminderSync />
      <KitchenBackgroundTasks />
      {children}
    </Context.Provider>
  );
}
function KitchenBackgroundTasks() {
  const kitchen = useKitchen();
  useAutomaticBackup(kitchen.account, kitchen.ready, kitchen.data);
  useMealPlanSync(kitchen);
  useKitchenSync(kitchen);
  usePantryInventorySync(kitchen);
  return <AppleSurfaces account={kitchen.account} ready={kitchen.ready} data={kitchen.data} />;
}
function StockReminderSync() {
  const { data, ready, account, setReminderError } = useKitchen();
  const { t } = useTranslation();
  const [resume, setResume] = useState(0);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") setResume((value) => value + 1);
    });
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    if (account === "loading" || (!ready && account !== "signed-out")) return;
    const signedIn = ready && !["signed-out", "loading"].includes(account);
    const stockPlan =
      signedIn && data.remindersEnabled
        ? stockReminderPlan(
            data.stock,
            new Date(),
            t("kitchen.reminderTitle"),
            (names) => t("kitchen.reminderBody", { names }),
          )
        : [];
    const cellarPlan =
      signedIn && data.cellarRemindersEnabled !== false
        ? cellarReminderPlan(data.wines ?? [], new Date(), {
            drinkTitle: t("cellar.reminderDrinkTitle"),
            drinkBody: (names, count) => t("cellar.reminderList", { summary: t("cellar.reminderDrinkBody", { count }), names }),
            peakTitle: t("cellar.reminderPeakTitle"),
            peakBody: (names, count) => t("cellar.reminderList", { summary: t("cellar.reminderPeakBody", { count }), names }),
          })
        : [];
    const plan = [...stockPlan, ...cellarPlan];
    const wanted = Boolean(data.remindersEnabled) || cellarPlan.length > 0;
    let current = true;
    void replaceStockReminders(plan)
      .then((result) => {
        if (current)
          setReminderError(wanted && !result);
      })
      .catch(() => {
        if (current) setReminderError(wanted);
      });
    return () => {
      current = false;
    };
  }, [data.stock, data.remindersEnabled, data.wines, data.cellarRemindersEnabled, ready, account, t, setReminderError, resume]);
  return null;
}
export function useKitchen() {
  const store = useContext(Context);
  if (!store) throw new Error("KitchenProvider missing");
  const state = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );
  return {
    ...state,
    account: store.account,
    setReminderError: store.setReminderError,
    setTimerPersistenceError: store.setTimerPersistenceError,
    update: store.update,
    reload: store.load,
  };
}

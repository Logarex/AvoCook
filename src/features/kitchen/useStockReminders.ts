import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { useKitchen } from "./KitchenProvider";
import { getKitchenNative, replaceStockReminders } from "./kitchenNative";
import { stockReminderPlan } from "./stockReminders";

/** Turns the "use it soon" reminders for food on or off, asking for permission first. */
export function useStockReminders() {
  const { t } = useTranslation();
  const kitchen = useKitchen();
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const toggle = useCallback(() => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    void (async () => {
      try {
        if (kitchen.data.remindersEnabled) {
          await kitchen.update((data) => ({ ...data, remindersEnabled: false }));
          await replaceStockReminders([]);
          return;
        }
        const native = getKitchenNative();
        if (!native || !(await native.requestReminderPermission())) {
          Alert.alert(t("kitchen.remindersUnavailable"));
          return;
        }
        const plan = stockReminderPlan(kitchen.data.stock, new Date(), t("kitchen.reminderTitle"), (names) => t("kitchen.reminderBody", { names }));
        if (!(await replaceStockReminders(plan))) throw new Error("Reminder scheduling unavailable");
        await kitchen.update((data) => ({ ...data, remindersEnabled: true }));
      } catch {
        Alert.alert(t("common.error"), t("kitchen.saveError"));
      } finally {
        pending.current = false;
        setBusy(false);
      }
    })();
  }, [kitchen, t]);
  return { enabled: Boolean(kitchen.data.remindersEnabled), busy, toggle };
}

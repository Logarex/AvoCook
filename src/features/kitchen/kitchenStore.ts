import {
  newKitchenId,
  emptyKitchen,
  parseKitchenData,
  type KitchenData,
} from "./kitchen";
import { getMealPlanState } from "./mealPlanState";
import { shareMeals } from "./mealPlanSync";

type Storage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};
export function kitchenStorageKey(account: string) {
  return `kitchen.v1:${encodeURIComponent(account)}`;
}
export function createKitchenStore(storage: Storage, account: string) {
  let snapshot = {
    data: emptyKitchen(),
    ready: false,
    error: false,
    reminderError: false,
    timerPersistenceError: false,
  };
  let pending: Promise<unknown> = Promise.resolve();
  const listeners = new Set<() => void>();
  const publish = (next: typeof snapshot) => {
    snapshot = next;
    listeners.forEach((listener) => listener());
  };
  function serialize<T>(task: () => Promise<T>) {
    const next = pending.then(task);
    pending = next.catch(() => undefined);
    return next;
  }
  return {
    account,
    setTimerPersistenceError: (timerPersistenceError: boolean) => {
      if (snapshot.timerPersistenceError !== timerPersistenceError)
        publish({ ...snapshot, timerPersistenceError });
    },
    setReminderError: (reminderError: boolean) => {
      if (snapshot.reminderError !== reminderError)
        publish({ ...snapshot, reminderError });
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    load: () =>
      serialize(async () => {
        try {
          const raw = await storage.getItem(kitchenStorageKey(account));
          const loaded =
            raw === null ? emptyKitchen() : parseKitchenData(JSON.parse(raw));
          const data = {
            ...loaded,
            shoppingGroupId: loaded.shoppingGroupId ?? newKitchenId(),
          };
          if (!loaded.shoppingGroupId) {
            await storage.setItem(
              kitchenStorageKey(account),
              JSON.stringify(data),
            );
          }
          publish({
            reminderError: snapshot.reminderError,
            timerPersistenceError: snapshot.timerPersistenceError,
            data,
            ready: true,
            error: false,
          });
        } catch (error) {
          publish({ ...snapshot, ready: false, error: true });
          throw error;
        }
      }),
    update: (change: (data: KitchenData) => KitchenData, options?: { remote?: boolean }) =>
      serialize(async () => {
        if (!snapshot.ready) throw new Error("Kitchen storage unavailable");
        const data = parseKitchenData(change(snapshot.data));
        const plan = getMealPlanState();
        if (!options?.remote && plan.account === account && plan.config?.mode === "shared" && plan.readOnly &&
          JSON.stringify(shareMeals(data.meals, [])) !== JSON.stringify(shareMeals(snapshot.data.meals, [])))
          throw new Error("This shared meal plan is read-only");
        await storage.setItem(kitchenStorageKey(account), JSON.stringify(data));
        publish({
          reminderError: snapshot.reminderError,
          timerPersistenceError: snapshot.timerPersistenceError,
          data,
          ready: true,
          error: false,
        });
      }),
  };
}

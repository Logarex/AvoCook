import type { StockReminder } from "../kitchen/kitchenNative";
import { wineStage, wineTitle } from "./cellar";
import type { Wine } from "./types";

type Texts = {
  drinkTitle: string;
  drinkBody: (names: string, count: number) => string;
  peakTitle: string;
  peakBody: (names: string, count: number) => string;
};

const MAX_NAMES = 3;
/** iOS keeps 64 pending local notifications: the cellar uses a handful, grouped. */
export const MAX_CELLAR_REMINDERS = 6;

function names(wines: Wine[]) {
  const titles = [...new Set(wines.map(wineTitle))];
  return titles.length > MAX_NAMES ? `${titles.slice(0, MAX_NAMES).join(", ")}…` : titles.join(", ");
}

function at(year: number, month: number, day: number) {
  return new Date(year, month, day, 10, 0, 0, 0);
}

/**
 * Local reminders, nothing leaves the phone:
 * - on the first day of each of the next three months, the bottles to drink this year;
 * - on 10 January, the bottles that reach their peak that year.
 */
export function cellarReminderPlan(wines: Wine[], now: Date, texts: Texts): StockReminder[] {
  const inCellar = wines.filter((wine) => wine.quantity > 0 && wine.window);
  const plan: StockReminder[] = [];
  const year = now.getFullYear();
  for (let offset = 1; offset <= 3; offset += 1) {
    const date = at(year, now.getMonth() + offset, 1);
    const urgent = inCellar.filter((wine) => ["drinkSoon", "past"].includes(wineStage(wine, date.getFullYear())));
    if (!urgent.length) continue;
    const count = urgent.reduce((sum, wine) => sum + wine.quantity, 0);
    plan.push({
      id: `cellar-drink-${date.getFullYear()}-${date.getMonth() + 1}`,
      title: texts.drinkTitle,
      body: texts.drinkBody(names(urgent), count),
      date: date.toISOString().replace(/\.\d{3}Z$/, "Z"),
    });
  }
  for (let next = year + 1; next <= year + 3 && plan.length < MAX_CELLAR_REMINDERS; next += 1) {
    const reaching = inCellar.filter((wine) => wine.window?.peakFrom === next);
    if (!reaching.length) continue;
    const count = reaching.reduce((sum, wine) => sum + wine.quantity, 0);
    plan.push({
      id: `cellar-peak-${next}`,
      title: texts.peakTitle,
      body: texts.peakBody(names(reaching), count),
      date: at(next, 0, 10).toISOString().replace(/\.\d{3}Z$/, "Z"),
    });
  }
  return plan.slice(0, MAX_CELLAR_REMINDERS);
}

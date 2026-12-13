import type { MealPlanConfig } from "./mealPlanSync";

export type PlanPerson = { id: string; name: string; owner: boolean; canEdit: boolean };
export type MealPlanState = {
  account: string; loaded: boolean; config: MealPlanConfig | null;
  syncing: boolean; failed: boolean; lastSync: string | null;
  readOnly: boolean; people: PlanPerson[]; completeAccess: boolean;
};
export const initialMealPlanState: MealPlanState = { account: "", loaded: false, config: null, syncing: false, failed: false, lastSync: null, readOnly: false, people: [], completeAccess: false };
let state = initialMealPlanState;
const listeners = new Set<() => void>();
export const getMealPlanState = () => state;
export const subscribeMealPlan = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export function publishMealPlan(patch: Partial<MealPlanState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

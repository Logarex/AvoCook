import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { emptyKitchen, type KitchenData, type Meal } from "../features/kitchen/kitchen";
import { connectSharedPlan, planConfigKey, restorePreviousPlan, setMealPlanMode, useMealPlanSync } from "../features/kitchen/useMealPlanSync";
import { getMealPlanState, initialMealPlanState, publishMealPlan } from "../features/kitchen/mealPlanState";
import { shareMeals } from "../features/kitchen/mealPlanSync";
import { createKitchenStore } from "../features/kitchen/kitchenStore";

const mocks = vi.hoisted(() => ({
  saved: new Map<string, string>(),
  get: vi.fn(), put: vi.fn(), account: "first", appState: { currentState: "active", addEventListener: vi.fn(() => ({ remove: vi.fn() })) },
  initial: {} as KitchenData,
}));
vi.mock("@react-native-async-storage/async-storage", () => ({ default: {
  getItem: async (key: string) => mocks.saved.get(key) ?? null,
  setItem: async (key: string, value: string) => { mocks.saved.set(key, value); },
} }));
vi.mock("react-native", () => ({ AppState: mocks.appState }));
vi.mock("../features/auth/AuthProvider", () => {
  const client = { getJsonWebDavVersioned: mocks.get, putJsonWebDav: mocks.put, getMealPlanAccess: async () => ({ people: [], complete: false }), getCurrentUser: async () => ({ id: "alice" }) };
  return { useAuth: () => ({ getClient: () => client, isLocalMode: false }) };
});
vi.mock("../features/recipes/RecipesProvider", () => {
  const recipes = [{ id: "r", name: "Soup" }];
  return { useRecipes: () => ({ recipes, loading: false }) };
});
const meal = (patch: Partial<Meal> = {}): Meal => ({ id: "m", recipeId: "r", date: "2026-12-12", slot: "dinner", servings: 2, title: "Soup", notes: "private", ...patch });
const document = (meals = [meal()]) => ({ app: "AvoCook meal plan", schema: 1, meals: shareMeals(meals, []) });
let screen: ReactTestRenderer | undefined;
let current: KitchenData;
let edit: (change: (data: KitchenData) => KitchenData) => Promise<void>;
function Probe({ account = "first" }: { account?: string }) {
  const [data, setData] = React.useState(mocks.initial);
  const update = React.useCallback(async (change: (data: KitchenData) => KitchenData) => { setData((value) => change(value)); }, []);
  React.useEffect(() => { current = data; edit = update; });
  useMealPlanSync({ account, data, ready: true, update });
  return null;
}
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks(); mocks.saved.clear();
  mocks.initial = { ...emptyKitchen(), meals: [meal()] };
  mocks.saved.set(planConfigKey("first"), JSON.stringify({ mode: "shared", folder: "Shared" }));
  mocks.saved.set("meal-plan.base.v1:first:Shared", JSON.stringify(document().meals));
  mocks.get.mockResolvedValue({ data: document(), etag: '"1"' });
  mocks.put.mockResolvedValue(undefined);
  publishMealPlan({ ...initialMealPlanState });
});
afterEach(async () => { await act(async () => screen?.unmount()); screen = undefined; vi.useRealTimers(); vi.unstubAllGlobals(); });

it("loads the per-account configuration before contacting the shared target", async () => {
  await act(async () => { screen = create(React.createElement(Probe)); });
  expect(mocks.get).toHaveBeenCalledWith("Shared/meal-plan.json");
  expect(getMealPlanState()).toMatchObject({ account: "first", loaded: true, failed: false });
  expect(current.meals[0].notes).toBe("private");
});
it("leaves personal and device-only modes to their respective owners", async () => {
  mocks.saved.set(planConfigKey("first"), '{"mode":"personal"}');
  await act(async () => { screen = create(React.createElement(Probe)); });
  expect(mocks.get).not.toHaveBeenCalled();
  await act(async () => { await setMealPlanMode("first", { mode: "local" }); });
  expect(mocks.get).not.toHaveBeenCalled();
});
it("does not apply an old household response after changing modes", async () => {
  let finish!: (value: unknown) => void;
  mocks.get.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  await act(async () => { screen = create(React.createElement(Probe)); });
  await act(async () => { await setMealPlanMode("first", { mode: "local" }); });
  await act(async () => { finish({ data: document([meal({ servings: 9 })]), etag: '"2"' }); });
  expect(current.meals[0].servings).toBe(2);
  expect(getMealPlanState().config?.mode).toBe("local");
});
it("keeps changes made locally while a remote read was running", async () => {
  let finish!: (value: unknown) => void;
  mocks.get.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  await act(async () => { screen = create(React.createElement(Probe)); });
  await act(async () => { await edit((data) => ({ ...data, meals: [meal({ servings: 4 })] })); });
  await act(async () => { finish({ data: document([meal({ date: "2026-12-13" })]), etag: '"2"' }); });
  expect(current.meals[0]).toMatchObject({ servings: 4, date: "2026-12-13", notes: "private" });
});
it("drops a previous account response", async () => {
  let finish!: (value: unknown) => void;
  mocks.get.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  await act(async () => { screen = create(React.createElement(Probe)); });
  await act(async () => { screen!.update(React.createElement(Probe, { account: "second" })); });
  await act(async () => { finish({ data: document([meal({ servings: 8 })]), etag: '"2"' }); });
  expect(current.meals[0].servings).toBe(2);
  expect(getMealPlanState().account).toBe("second");
});
it("keeps changes local when Nextcloud denies the write", async () => {
  mocks.initial.meals = [meal({ servings: 7 })];
  mocks.put.mockRejectedValue({ status: 403 });
  await act(async () => { screen = create(React.createElement(Probe)); });
  expect(current.meals[0]).toMatchObject({ servings: 7, notes: "private" });
  expect(getMealPlanState()).toMatchObject({ failed: true, readOnly: true });
});
it("backs up the previous meals before joining and restores them without touching the remote", async () => {
  const store = { account: "first", ready: true, data: mocks.initial, update: vi.fn(async (change: (data: KitchenData) => KitchenData) => { store.data = change(store.data); }) };
  mocks.get.mockResolvedValue({ data: document([meal({ servings: 6 })]), etag: '"1"' });
  const client = { getJsonWebDavVersioned: mocks.get, putJsonWebDav: mocks.put } as never;
  await connectSharedPlan(store, client, "Shared", false, []);
  expect(store.data.meals[0].servings).toBe(6);
  await restorePreviousPlan(store);
  expect(store.data.meals[0]).toMatchObject({ servings: 2, notes: "private" });
  expect(mocks.put).not.toHaveBeenCalled();
});
it("never overwrites an existing document during creation", async () => {
  const store = { account: "first", ready: true, data: mocks.initial, update: vi.fn() };
  await expect(connectSharedPlan(store, { getJsonWebDavVersioned: mocks.get, putJsonWebDav: mocks.put } as never, "Shared", true, [])).rejects.toThrow();
  expect(store.update).not.toHaveBeenCalled(); expect(mocks.put).not.toHaveBeenCalled();
});
it("prevents local changes to a read-only plan while allowing private notes and remote updates", async () => {
  const storage = { getItem: async () => JSON.stringify(mocks.initial), setItem: vi.fn(async () => {}) };
  const store = createKitchenStore(storage, "first"); await store.load();
  publishMealPlan({ ...initialMealPlanState, account: "first", loaded: true, config: { mode: "shared", folder: "Shared" }, readOnly: true });
  await expect(store.update((data) => ({ ...data, meals: [meal({ servings: 4 })] }))).rejects.toThrow("read-only");
  await store.update((data) => ({ ...data, meals: [meal({ notes: "changed private note" })] }));
  expect(store.getSnapshot().data.meals[0].notes).toBe("changed private note");
  await store.update((data) => ({ ...data, meals: [meal({ servings: 6 })] }), { remote: true });
  expect(store.getSnapshot().data.meals[0].servings).toBe(6);
});

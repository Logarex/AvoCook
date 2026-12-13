import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useKitchenSync, useKitchenSyncState, setKitchenSyncEnabled } from "../features/kitchen/useKitchenSync";
import { emptyKitchen } from "../features/kitchen/kitchen";
import { syncedPart } from "../features/kitchen/kitchenSync";

const mocks = vi.hoisted(() => ({ getItem: vi.fn(), setItem: vi.fn(async () => {}), removeItem: vi.fn(async () => {}),
  sync: vi.fn(), client: {}, planLoaded: true, planConfig: null as null | { mode: string }, inventory: { account: "first", loaded: true, config: null as null | { cellar?: { id: number } } } }));
vi.mock("@react-native-async-storage/async-storage", () => ({ default: mocks }));
vi.mock("react-native", () => ({ AppState: { addEventListener: () => ({ remove() {} }) } }));
vi.mock("../features/auth/AuthProvider", () => ({ useAuth: () => ({ getClient: () => mocks.client, isLocalMode: false }) }));
vi.mock("../features/pantry/usePantryInventory", () => ({ usePantryInventoryState: () => mocks.inventory }));
vi.mock("../features/kitchen/mealPlanState", () => {
  const states = new Map<string, { account: string; loaded: boolean; config: unknown }>();
  return {
    getMealPlanState: () => {
      const account = mocks.inventory.account;
      const previous = states.get(account);
      if (!previous || previous.config !== mocks.planConfig || previous.loaded !== mocks.planLoaded)
        states.set(account, { account, loaded: mocks.planLoaded, config: mocks.planConfig });
      return states.get(account);
    },
    subscribeMealPlan: () => () => {},
  };
});
vi.mock("../features/kitchen/kitchenSync", async (original) => ({ ...await original<object>(), syncKitchenWithRemote: mocks.sync }));
let screen: ReactTestRenderer | undefined;
let state: ReturnType<typeof useKitchenSyncState>;
type Store = Parameters<typeof useKitchenSync>[0];
function Probe({ store }: { store: Store }) {
  useKitchenSync(store);
  const current = useKitchenSyncState();
  React.useEffect(() => { state = current; });
  return null;
}
const makeStore = (account: string): Store => ({ account, ready: true, data: emptyKitchen(), update: vi.fn(async () => {}) });
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks();
  mocks.inventory.account = "first";
  mocks.planConfig = null;
  mocks.planLoaded = true;
  mocks.inventory.config = null;
  mocks.inventory.loaded = true;
  mocks.getItem.mockImplementation(async (key: string) => key.includes("enabled") ? "true" : null);
  mocks.sync.mockResolvedValue({ merged: syncedPart(emptyKitchen()) });
});
afterEach(async () => {
  await act(async () => screen?.unmount());
  screen = undefined;
  vi.unstubAllGlobals();
});
it("drops a response from the previous account without blocking the new account", async () => {
  let finish!: (value: { merged: ReturnType<typeof syncedPart> }) => void;
  mocks.sync.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  const first = makeStore("first");
  const second = makeStore("second");
  await act(async () => { screen = create(React.createElement(Probe, { store: first })); });
  mocks.inventory.account = "second";
  await act(async () => { screen!.update(React.createElement(Probe, { store: second })); });
  expect(mocks.sync).toHaveBeenCalledTimes(2);
  expect(second.update).toHaveBeenCalledTimes(1);
  await act(async () => { finish({ merged: syncedPart(emptyKitchen()) }); });
  expect(first.update).not.toHaveBeenCalled();
  expect(second.update).toHaveBeenCalledTimes(1);
  expect(state).toMatchObject({ account: "second", syncing: false, failed: false });
});
it("ignores a response after synchronization has been disabled", async () => {
  let finish!: (value: { merged: ReturnType<typeof syncedPart> }) => void;
  mocks.sync.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  const store = makeStore("first");
  await act(async () => { screen = create(React.createElement(Probe, { store })); });
  await act(async () => { await setKitchenSyncEnabled("first", false); });
  await act(async () => { finish({ merged: syncedPart(emptyKitchen()) }); });
  expect(store.update).not.toHaveBeenCalled();
  expect(state.enabled).toBe(false);
  expect(state.syncing).toBe(false);
});

it("waits for Pantry configuration before sending stock to the kitchen file", async () => {
  mocks.inventory.loaded = false;
  const store = makeStore("first");
  await act(async () => { screen = create(React.createElement(Probe, { store })); });
  expect(mocks.sync).not.toHaveBeenCalled();
  mocks.inventory.loaded = true;
  await act(async () => { screen!.update(React.createElement(Probe, { store })); });
  expect(mocks.sync).toHaveBeenCalledTimes(1);
});

it("waits for the planning mode before sending meals to the personal kitchen file", async () => {
  mocks.planLoaded = false;
  const store = makeStore("first");
  await act(async () => { screen = create(React.createElement(Probe, { store })); });
  expect(mocks.sync).not.toHaveBeenCalled();
  mocks.planLoaded = true;
  await act(async () => { screen!.update(React.createElement(Probe, { store })); });
  expect(mocks.sync).toHaveBeenCalledTimes(1);
});

it.each(["shared", "local"])("does not upload or restore personal kitchen meals when planning mode is %s", async (mode) => {
  mocks.planConfig = { mode };
  const store = makeStore("first");
  store.data.meals = [{ id: "current", recipeId: "", title: "Current plan", date: "2026-12-12", slot: "dinner", servings: 2 }];
  const remote = { ...syncedPart(emptyKitchen()), meals: [{ ...store.data.meals[0], id: "old", title: "Old private plan" }] };
  mocks.sync.mockResolvedValueOnce({ merged: remote });
  let after = store.data;
  store.update = vi.fn(async (change) => { after = change(store.data); });
  await act(async () => { screen = create(React.createElement(Probe, { store })); });
  expect(mocks.sync.mock.calls[0][1].meals).toEqual([]);
  expect(after.meals).toEqual(store.data.meals);
});


it("lets Pantry own the cellar and prevents the kitchen file from restoring stale bottles", async () => {
  mocks.inventory.config = { cellar: { id: 2 } };
  const store = makeStore("first");
  store.data.wines = [{ id: "pantry", name: "Pantry bottle", color: "red", quantity: 2, size: 75, addedAt: "2026-12-06" }];
  store.data.wineMoves = [];
  const remote = { ...syncedPart(emptyKitchen()), wines: [{ ...store.data.wines![0], id: "stale", name: "Old bottle" }] };
  mocks.sync.mockResolvedValueOnce({ merged: remote });
  let after = store.data;
  store.update = vi.fn(async (change) => { after = change(store.data); });
  await act(async () => { screen = create(React.createElement(Probe, { store })); });
  const sent = mocks.sync.mock.calls[0][1];
  expect(sent.wines).toEqual([]);
  expect(sent.wineMoves).toEqual([]);
  expect(after.wines).toEqual(store.data.wines);
  expect(after.wineMoves).toEqual([]);
});

import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { usePantryInventorySync, usePantryInventoryState } from "../features/pantry/usePantryInventory";
import { emptyKitchen } from "../features/kitchen/kitchen";
import type { InventoryConfig } from "../features/pantry/inventorySync";
const mocks = vi.hoisted(() => ({ stored: new Map<string, string>(), sync: vi.fn(), credentials: { serverUrl: "https://cloud.example", username: "alice", appPassword: "secret" } }));
vi.mock("@react-native-async-storage/async-storage", () => ({ default: {
  getItem: vi.fn(async (key: string) => mocks.stored.get(key) ?? null),
  setItem: vi.fn(async (key: string, value: string) => { mocks.stored.set(key, value); }),
  removeItem: vi.fn(async (key: string) => { mocks.stored.delete(key); }),
} }));
vi.mock("react-native", () => ({ AppState: { currentState: "active", addEventListener: () => ({ remove() {} }) } }));
vi.mock("../features/auth/AuthProvider", () => ({ useAuth: () => ({ credentials: mocks.credentials, isLocalMode: false }) }));
vi.mock("../features/pantry/inventorySync", async (original) => ({ ...await original<object>(), syncInventory: mocks.sync }));
type Store = Parameters<typeof usePantryInventorySync>[0];
let screen: ReactTestRenderer | undefined;
let state: ReturnType<typeof usePantryInventoryState>;
const makeStore = (account: string): Store => ({ account, ready: true, data: emptyKitchen(), update: vi.fn(async () => {}) });
function Probe({ store }: { store: Store }) {
  usePantryInventorySync(store);
  const current = usePantryInventoryState();
  React.useEffect(() => { state = current; });
  return null;
}
const config = (id: number): InventoryConfig => ({ house: { id: 1, name: "Home" }, locations: Object.fromEntries(["fridge", "cupboard", "freezer"].map((key) => [key, { id, name: key, canEdit: true }])) as InventoryConfig["locations"] });
function save(account: string, id: number) {
  mocks.stored.set(`inventory.pantry.v1:${encodeURIComponent(account)}`, JSON.stringify({ config: config(id), base: null, out: [], lastSync: null }));
}
const result = { stock: [], base: {}, out: [], pushed: 0, pulled: 0, rejected: 0 };
beforeEach(() => { vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true); vi.clearAllMocks(); mocks.stored.clear(); });
afterEach(async () => { await act(async () => screen?.unmount()); screen = undefined; vi.unstubAllGlobals(); });

it("drops an old account's response without clearing the new account's active status", async () => {
  save("first", 1); save("second", 2);
  let firstDone!: (value: typeof result) => void;
  let secondDone!: (value: typeof result) => void;
  mocks.sync.mockImplementationOnce(() => new Promise((resolve) => { firstDone = resolve; }))
    .mockImplementationOnce(() => new Promise((resolve) => { secondDone = resolve; }));
  const first = makeStore("first"), second = makeStore("second");
  await act(async () => { screen = create(React.createElement(Probe, { store: first })); });
  expect(mocks.sync).toHaveBeenCalledTimes(1);
  await act(async () => { screen!.update(React.createElement(Probe, { store: second })); });
  expect(mocks.sync).toHaveBeenCalledTimes(2);
  expect(mocks.sync.mock.calls[1][1].locations.fridge.id).toBe(2);
  await act(async () => { firstDone(result); });
  expect(first.update).not.toHaveBeenCalled();
  expect(second.update).not.toHaveBeenCalled();
  expect(state).toMatchObject({ account: "second", syncing: true });
  await act(async () => { secondDone(result); });
  expect(second.update).toHaveBeenCalledOnce();
  expect(state.syncing).toBe(false);
});

it("ignores a response if inventories changed in the same household", async () => {
  save("first", 1);
  let finish!: (value: typeof result) => void;
  mocks.sync.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  const store = makeStore("first");
  await act(async () => { screen = create(React.createElement(Probe, { store })); });
  save("first", 3);
  await act(async () => { finish(result); });
  expect(store.update).not.toHaveBeenCalled();
  expect(JSON.parse([...mocks.stored.values()][0]).config.locations.fridge.id).toBe(3);
});

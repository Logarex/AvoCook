import { describe, expect, it, vi } from "vitest";
import { addWine, removeBottles, type CellarData } from "../features/cellar/cellar";
import { applyCellarSync, bottlesFromPantry, isCellarPantryBase, syncCellarWithPantry } from "../features/pantry/cellarPantrySync";
import { PantryError, type PantryInventoryItem } from "../features/pantry/pantryClient";
import { findCellarInventory, parseSavedInventory, setCellarInPantry } from "../features/pantry/usePantryInventory";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { PantryClient } from "../features/pantry/pantryClient";

vi.mock("react-native", () => ({ AppState: { currentState: "active", addEventListener: () => ({ remove: () => undefined }) } }));
vi.mock("@react-native-async-storage/async-storage", () => ({ default: { getItem: vi.fn(), setItem: vi.fn(), removeItem: vi.fn() } }));
vi.mock("../features/auth/AuthProvider", () => ({ useAuth: () => ({}) }));

/** In-memory Pantry inventory with the same rules as the real API. */
function fakePantry(items: Partial<PantryInventoryItem>[] = [], readOnly = false) {
  let next = 100;
  const rows = new Map<number, PantryInventoryItem>();
  for (const item of items) {
    const id = item.id ?? next++;
    rows.set(id, { id, listId: 7, name: "", quantity: null, ...item } as PantryInventoryItem);
  }
  const calls: string[] = [];
  return {
    rows,
    calls,
    inventoryItems: async () => [...rows.values()],
    addInventoryItem: async (_house: number, listId: number, input: { name: string; quantity?: string }) => {
      if (readOnly) throw new PantryError("forbidden");
      calls.push(`add ${input.name} ${input.quantity}`);
      const item = { id: next++, listId, name: input.name, quantity: input.quantity ?? null } as PantryInventoryItem;
      rows.set(item.id, item);
      return item;
    },
    updateInventoryItem: async (_house: number, _list: number, itemId: number, patch: { name?: string; quantity?: string }) => {
      if (readOnly) throw new PantryError("forbidden");
      calls.push(`update ${itemId} ${patch.quantity}`);
      const item = { ...rows.get(itemId)!, ...patch };
      rows.set(itemId, item);
      return item;
    },
    deleteInventoryItem: async (_house: number, _list: number, itemId: number) => {
      calls.push(`delete ${itemId}`);
      rows.delete(itemId);
    },
  };
}

const empty: CellarData = { wines: [], moves: [] };
const withWine = (quantity = 6) => addWine(empty, { name: "Chablis Premier Cru", color: "white", vintage: 2021, quantity }, "purchase", "2026-11-01");

describe("cellar in Nextcloud Pantry", () => {
  it("reads bottle counts written by people", () => {
    expect(bottlesFromPantry("6")).toBe(6);
    expect(bottlesFromPantry(" 12 bouteilles")).toBe(12);
    expect(bottlesFromPantry("quelques")).toBeUndefined();
    expect(bottlesFromPantry(null)).toBeUndefined();
  });

  it("creates one Pantry item per wine, then links it", async () => {
    const pantry = fakePantry();
    const { cellar, wineId } = withWine();
    const result = await syncCellarWithPantry(pantry, 1, 7, cellar, null, true, "2026-11-02");
    expect(pantry.calls).toEqual(["add Chablis Premier Cru 2021 6"]);
    expect(result.base[wineId]).toMatchObject({ quantity: 6, name: "Chablis Premier Cru 2021" });
    const again = await syncCellarWithPantry(pantry, 1, 7, result.cellar, result.base, true, "2026-11-02");
    expect(pantry.calls).toHaveLength(1);
    expect(again.pushed + again.pulled).toBe(0);
  });

  it("sends bottles opened in AvoCook and counts changed in Pantry", async () => {
    const pantry = fakePantry();
    const { cellar, wineId } = withWine();
    const first = await syncCellarWithPantry(pantry, 1, 7, cellar, null);
    const opened = removeBottles(first.cellar, wineId, 2, "opened", "2026-11-03");
    const second = await syncCellarWithPantry(pantry, 1, 7, opened, first.base);
    expect([...pantry.rows.values()][0].quantity).toBe("4");
    pantry.rows.set(first.base[wineId].itemId, { ...pantry.rows.get(first.base[wineId].itemId)!, quantity: "1" });
    const third = await syncCellarWithPantry(pantry, 1, 7, second.cellar, second.base, true, "2026-11-04");
    expect(third.cellar.wines[0].quantity).toBe(1);
    expect(third.cellar.moves.at(-1)).toMatchObject({ delta: -3, reason: "correction", date: "2026-11-04" });
  });

  it("keeps this phone's count when both sides changed", async () => {
    const pantry = fakePantry();
    const { cellar, wineId } = withWine();
    const first = await syncCellarWithPantry(pantry, 1, 7, cellar, null);
    pantry.rows.set(first.base[wineId].itemId, { ...pantry.rows.get(first.base[wineId].itemId)!, quantity: "5" });
    const local = removeBottles(first.cellar, wineId, 3, "opened");
    const result = await syncCellarWithPantry(pantry, 1, 7, local, first.base);
    expect(result.cellar.wines[0].quantity).toBe(3);
    expect([...pantry.rows.values()][0].quantity).toBe("3");
  });

  it("adds wines created in Pantry and recognises their appellation", async () => {
    const pantry = fakePantry([{ id: 9, name: "Pauillac 2015", quantity: "3 bouteilles" }]);
    const result = await syncCellarWithPantry(pantry, 1, 7, empty, null);
    expect(result.cellar.wines[0]).toMatchObject({ name: "Pauillac", vintage: 2015, color: "red", quantity: 3 });
    expect(result.cellar.moves[0]).toMatchObject({ delta: 3, reason: "import" });
    expect(Object.values(result.base)[0].itemId).toBe(9);
  });

  it("links an existing item by name without losing bottles on either side", async () => {
    const pantry = fakePantry([{ id: 9, name: "chablis premier cru 2021", quantity: "8" }]);
    const result = await syncCellarWithPantry(pantry, 1, 7, withWine(6).cellar, null);
    expect(result.cellar.wines).toHaveLength(1);
    expect(result.cellar.wines[0].quantity).toBe(8);
  });

  it("follows deletions on both sides", async () => {
    const pantry = fakePantry();
    const { cellar, wineId } = withWine();
    const first = await syncCellarWithPantry(pantry, 1, 7, cellar, null);
    pantry.rows.clear();
    const gone = await syncCellarWithPantry(pantry, 1, 7, first.cellar, first.base);
    expect(gone.cellar.wines[0].quantity).toBe(0);
    const other = fakePantry();
    const linked = await syncCellarWithPantry(other, 1, 7, cellar, null);
    await syncCellarWithPantry(other, 1, 7, { wines: [], moves: [] }, linked.base);
    expect(other.calls.at(-1)).toBe(`delete ${linked.base[wineId].itemId}`);
  });

  it("never writes to a read-only inventory and reports it", async () => {
    const pantry = fakePantry([], true);
    const result = await syncCellarWithPantry(pantry, 1, 7, withWine().cellar, null, true);
    expect(result.rejected).toBe(1);
    expect(pantry.rows.size).toBe(0);
  });

  it("merges a round's result with bottles opened while it ran", () => {
    const sent = withWine(6);
    const during = removeBottles(sent.cellar, sent.wineId, 1, "opened");
    const result = removeBottles(sent.cellar, sent.wineId, 2, "correction");
    const merged = applyCellarSync(sent.cellar, during, result);
    expect(merged.wines[0].quantity).toBe(3);
    expect(merged.moves).toHaveLength(3);
  });

  it("stores and validates the Pantry links", () => {
    expect(isCellarPantryBase({ a: { itemId: 1, quantity: 2, name: "x" } })).toBe(true);
    expect(isCellarPantryBase({ a: { itemId: "1" } })).toBe(false);
    const config = { house: { id: 1, name: "H" }, locations: { fridge: { id: 2, name: "F", canEdit: true }, cupboard: { id: 3, name: "C", canEdit: true }, freezer: { id: 4, name: "Z", canEdit: true } } };
    const saved = parseSavedInventory(JSON.stringify({ config: { ...config, cellar: { id: 7, name: "Cave", canEdit: true } }, base: null, out: [], lastSync: null, cellarBase: { w: { itemId: 9, quantity: 3, name: "x" } } }));
    expect(saved?.config.cellar?.id).toBe(7);
    expect(saved?.cellarBase?.w.itemId).toBe(9);
    expect(parseSavedInventory(JSON.stringify({ config: { ...config, cellar: { id: "bad" } }, base: null, out: [] }))).toBeNull();
    expect(parseSavedInventory(JSON.stringify({ config, base: null, out: [] }))?.config.cellar).toBeUndefined();
  });
});

describe("sharing the cellar after Pantry was set up", () => {
  const saved = {
    config: {
      house: { id: 7, name: "Home" },
      locations: { fridge: { id: 1, name: "Fridge", canEdit: true }, cupboard: { id: 2, name: "Cupboard", canEdit: true }, freezer: { id: 3, name: "Freezer", canEdit: true } },
    },
    base: null,
    out: [],
    lastSync: null,
  };

  it("recognises an inventory named like a cellar in every language", () => {
    expect(findCellarInventory([{ name: "Courses" }, { name: "Cave à vin" }])?.name).toBe("Cave à vin");
    expect(findCellarInventory([{ name: "Weinkeller" }, { name: "Keller" }])?.name).toBe("Keller");
    expect(findCellarInventory([{ name: "Cantina" }])?.name).toBe("Cantina");
    expect(findCellarInventory([{ name: "Fridge" }, { name: "Cavern of snacks" }])).toBeUndefined();
  });

  it("reuses the household's cellar inventory instead of creating another", async () => {
    vi.mocked(AsyncStorage.getItem).mockResolvedValue(JSON.stringify(saved));
    const inventories = vi.spyOn(PantryClient.prototype, "inventories").mockResolvedValue([{ id: 9, name: "Cave", canEdit: true }] as never);
    const create = vi.spyOn(PantryClient.prototype, "createInventory");
    await setCellarInPantry("acct", { serverUrl: "https://cloud.test", username: "u", appPassword: "p" } as never, true, "Cave");
    expect(inventories).toHaveBeenCalledWith(7);
    expect(create).not.toHaveBeenCalled();
    const written = JSON.parse(String(vi.mocked(AsyncStorage.setItem).mock.calls.at(-1)?.[1]));
    expect(written.config.cellar).toEqual({ id: 9, name: "Cave", canEdit: true });
  });

  it("creates the cellar inventory when the household has none, and can stop sharing it", async () => {
    vi.mocked(AsyncStorage.getItem).mockResolvedValue(JSON.stringify(saved));
    vi.spyOn(PantryClient.prototype, "inventories").mockResolvedValue([{ id: 1, name: "Fridge" }] as never);
    const create = vi.spyOn(PantryClient.prototype, "createInventory").mockResolvedValue({ id: 12, name: "Cave", canEdit: true } as never);
    await setCellarInPantry("acct", { serverUrl: "https://cloud.test", username: "u", appPassword: "p" } as never, true, "Cave");
    expect(create).toHaveBeenCalledWith(7, "Cave");
    vi.mocked(AsyncStorage.getItem).mockResolvedValue(String(vi.mocked(AsyncStorage.setItem).mock.calls.at(-1)?.[1]));
    await setCellarInPantry("acct", {} as never, false, "Cave");
    const written = JSON.parse(String(vi.mocked(AsyncStorage.setItem).mock.calls.at(-1)?.[1]));
    expect(written.config.cellar).toBeUndefined();
    expect(written.cellarBase).toBeNull();
  });
});

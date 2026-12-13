import { describe, expect, it, vi } from "vitest";
import { emptyKitchen, type Meal } from "../features/kitchen/kitchen";
import { createEmptyRecipe } from "../features/recipes/types";
import { applySharedMeals, mealPlanPath, mergeMeals, parseMealPlanConfig, readMealPlan, shareMeals, syncMealPlan, type MealPlanDocument, type SharedMeal } from "../features/kitchen/mealPlanSync";

const meal = (id = "m", patch: Partial<Meal> = {}): Meal => ({ id, date: "2026-12-12", slot: "dinner", recipeId: "r", servings: 2, ...patch });
const recipe = { ...createEmptyRecipe(), id: "r", name: "Soup" };
const doc = (meals: SharedMeal[]): MealPlanDocument => ({ app: "AvoCook meal plan", schema: 1, meals });

describe("shared Nextcloud meal plans", () => {
  it("only uploads planned meal fields, without personal notes or kitchen data", () => {
    const shared = shareMeals([meal("m", { notes: "private", title: "Soup", ingredients: ["1 carrot"] })], [recipe]);
    expect(shared[0]).toEqual({ id: "m", date: "2026-12-12", slot: "dinner", recipeId: "r", recipeName: "Soup", title: "Soup", ingredients: ["1 carrot"], servings: 2 });
    expect(JSON.stringify(shared)).not.toContain("private");
    expect(readMealPlan(doc([{ ...shared[0], notes: "injected private note" } as SharedMeal]))).toEqual(shared);
  });
  it("retains private notes and leaves the rest of the kitchen untouched on download", () => {
    const current = { ...emptyKitchen(), meals: [meal("m", { notes: "mine" })], journals: { r: { notes: "private notebook", changes: "", cooked: [], rating: 0, cost: "", difficulty: "" as const } } };
    const next = applySharedMeals(current, shareMeals([meal("m", { servings: 4, notes: "theirs" })], [recipe]), [recipe]);
    expect(next.meals[0]).toMatchObject({ servings: 4, notes: "mine", recipeId: "r" });
    expect(next.journals).toBe(current.journals);
    expect(next.stock).toBe(current.stock);
  });
  it("keeps meal names and source references when another account has no matching recipe", () => {
    const shared = shareMeals([meal()], [recipe]);
    const local = applySharedMeals(emptyKitchen(), shared, [{ ...recipe, name: "Different recipe with same ID" }]);
    expect(local.meals[0]).toMatchObject({ recipeId: "", title: "Soup", sharedRecipeId: "r", sharedRecipeName: "Soup" });
    expect(shareMeals(local.meals, [])).toEqual(shared);
    expect(applySharedMeals(local, shared, [recipe]).meals[0].recipeId).toBe("r");
  });
  it("preserves recipe references for leftovers and optional linked recipes", () => {
    const shared = shareMeals([meal("m", { kind: "leftovers", recipeId: "", linkedRecipeId: "r", title: "Leftover soup" })], [recipe]);
    const parsed = readMealPlan(doc(shared));
    expect(parsed[0].recipeId).toBe("r");
    expect(applySharedMeals(emptyKitchen(), parsed, [recipe]).meals[0]).toMatchObject({ linkedRecipeId: "r", recipeId: "", title: "Leftover soup" });
  });
  it.each(["", "../private", "https://evil.example/x", "foo\\bar", "one//two", "one/./two", "one/\u0000two"])("rejects unsafe planning folder %s", (folder) => {
    expect(() => mealPlanPath(folder)).toThrow();
  });
  it("normalizes mounted shared folders independently for each account", () => {
    expect(mealPlanPath(" /Family meals/ ")).toBe("Family meals/meal-plan.json");
    expect(parseMealPlanConfig('{"mode":"shared","folder":"/Family meals/"}')).toEqual({ mode: "shared", folder: "Family meals" });
    expect(() => parseMealPlanConfig('{"mode":"unknown"}')).toThrow();
  });
  it("rejects malformed, duplicate and foreign documents before writing", () => {
    for (const value of [{}, { ...doc([]), schema: 2 }, { ...doc([]), app: "AvoCook" }, doc([meal(), meal()]), doc([meal("m", { servings: -1 })])])
      expect(() => readMealPlan(value)).toThrow();
  });
  it("merges independent date and serving changes, additions and deletions", () => {
    const base = shareMeals([meal(), meal("deleted")], [recipe]);
    const mine = [{ ...base[0], servings: 4 }, { ...base[0], id: "local-new" }];
    const theirs = [{ ...base[0], date: "2026-12-13" }, base[1], { ...base[0], id: "remote-new" }];
    const combined = mergeMeals(base, mine, theirs);
    expect(combined[0]).toMatchObject({ servings: 4, date: "2026-12-13" });
    expect(combined.map((item) => item.id)).toEqual(["m", "local-new", "remote-new"]);
  });
  it("uses conditional writes and merges a fresh version after a competing update", async () => {
    const base = shareMeals([meal()], [recipe]);
    const remote = { getJsonWebDavVersioned: vi.fn()
      .mockResolvedValueOnce({ data: doc(base), etag: '"1"' })
      .mockResolvedValueOnce({ data: doc([{ ...base[0], date: "2026-12-13" }]), etag: '"2"' }),
      putJsonWebDav: vi.fn().mockRejectedValueOnce({ status: 412 }).mockResolvedValueOnce(undefined) };
    const merged = await syncMealPlan(remote, "Shared", [{ ...base[0], servings: 3 }], base);
    expect(merged[0]).toMatchObject({ servings: 3, date: "2026-12-13" });
    expect(remote.putJsonWebDav.mock.calls.map((call) => call[2])).toEqual(['"1"', '"2"']);
  });
  it("syncs two different account mounts without uploading kitchen journals", async () => {
    let remoteDoc = doc(shareMeals([meal()], [recipe])); let version = 1;
    const api = (folder: string) => ({
      getJsonWebDavVersioned: vi.fn(async (path: string) => { expect(path).toBe(mealPlanPath(folder)); return { data: structuredClone(remoteDoc), etag: `"${version}"` }; }),
      putJsonWebDav: vi.fn(async (_path: string, value: unknown, etag?: string | null) => { expect(etag).toBe(`"${version}"`); remoteDoc = value as MealPlanDocument; version++; }),
    });
    const base = structuredClone(remoteDoc.meals);
    await syncMealPlan(api("Owner plan"), "Owner plan", [{ ...base[0], servings: 5 }], base);
    const joined = await syncMealPlan(api("Accepted shared plan"), "Accepted shared plan", base, base);
    expect(joined[0].servings).toBe(5);
    expect(Object.keys(remoteDoc).sort()).toEqual(["app", "meals", "schema"]);
  });
  it.each([null, 'W/"weak"', ""])("does not write without a strong server version: %s", async (etag) => {
    const remote = { getJsonWebDavVersioned: vi.fn(async () => ({ data: doc([]), etag })), putJsonWebDav: vi.fn() };
    await expect(syncMealPlan(remote, "Shared", [meal()], [])).rejects.toThrow();
    expect(remote.putJsonWebDav).not.toHaveBeenCalled();
  });
  it("does not recreate missing shares or retry permission errors", async () => {
    const remote = { getJsonWebDavVersioned: vi.fn().mockResolvedValueOnce({ data: null, etag: null }).mockResolvedValue({ data: doc([]), etag: '"1"' }), putJsonWebDav: vi.fn().mockRejectedValue({ status: 403 }) };
    await expect(syncMealPlan(remote, "Shared", [meal()], [])).rejects.toThrow();
    expect(remote.putJsonWebDav).not.toHaveBeenCalled();
    await expect(syncMealPlan(remote, "Shared", [meal()], [])).rejects.toEqual({ status: 403 });
    expect(remote.putJsonWebDav).toHaveBeenCalledTimes(1);
  });
});

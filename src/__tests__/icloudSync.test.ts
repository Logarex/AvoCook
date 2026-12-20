import { describe, expect, it, vi } from "vitest";
import { emptyJournal, emptyKitchen } from "../features/kitchen/kitchen";
import { normalizeRecipe } from "../features/recipes/types";
import {
  applyCloudKitchen, cloudKitchen, exchangeCloudLibrary, mergeCloudLibrary, mergeCloudShopping,
  parseCloudLibrary, type CloudLibrary,
} from "../features/icloud/cloudLibrary";

function library(overrides: Partial<CloudLibrary> = {}): CloudLibrary {
  return {
    schema: 1, recipes: [], categories: [], favorites: [], hiddenCategories: [],
    kitchen: cloudKitchen(emptyKitchen()), shopping: [],
    preferences: { shoppingNotifications: true, backupReminders: true },
    ...overrides,
  };
}

function recipe(id: string) {
  return { id, recipe: normalizeRecipe({
    id, name: id, dateCreated: "2026-01-01", dateModified: "2026-01-01",
    recipeIngredient: ["200 g Flour"], recipeInstructions: ["Mix"], tool: ["Bowl"],
  }), photo: `image-${"a".repeat(64)}.jpg` };
}

function item(id: string, checked = false) {
  return { id, label: id, checked, recipeId: "", recipeName: "", createdAt: "2026-01-01", updatedAt: "2026-01-01" };
}

describe("iCloud personal library", () => {
  it("joins two existing libraries without deleting a device's data during first setup", () => {
    const left = library({ recipes: [recipe("Soup")], shopping: [item("Milk")], categories: ["Lunch"] });
    const right = library({
      recipes: [recipe("Bread")], shopping: [item("Eggs")], favorites: ["Dinner"],
      hiddenCategories: ["Drinks"],
      preferences: { shoppingNotifications: false, backupReminders: false },
      kitchen: { ...cloudKitchen(emptyKitchen()), shoppingGroupId: "shared-group", remindersEnabled: false },
    });
    const merged = mergeCloudLibrary(undefined, left, right);
    expect(merged.recipes.map(({ id }) => id)).toEqual(["Bread", "Soup"]);
    expect(merged.shopping?.map(({ id }) => id)).toEqual(["Milk", "Eggs"]);
    expect(merged.categories).toEqual(["Lunch"]);
    expect(merged.favorites).toEqual(["Dinner"]);
    expect(merged.hiddenCategories).toEqual(["Drinks"]);
    expect(merged.kitchen.shoppingGroupId).toBe("shared-group");
    expect(merged.kitchen.remindersEnabled).toBe(false);
    expect(merged.preferences).toEqual(right.preferences);
    expect(parseCloudLibrary(JSON.stringify(merged))).toEqual(merged);
  });

  it("propagates deletions while preserving independent changes", () => {
    const base = library({ recipes: [recipe("Soup"), recipe("Bread")], favorites: ["Lunch"], shopping: [item("Eggs"), item("Milk")] });
    const left: CloudLibrary = { ...base, recipes: [base.recipes[1]], shopping: [item("Eggs")] };
    const right: CloudLibrary = {
      ...base, recipes: [...base.recipes, recipe("Pie")], favorites: [],
      shopping: [item("Eggs", true), item("Milk"), item("Flour")],
    };
    const merged = mergeCloudLibrary(base, left, right);
    expect(merged.recipes.map(({ id }) => id)).toEqual(["Bread", "Pie"]);
    expect(merged.favorites).toEqual([]);
    expect(merged.shopping).toEqual([item("Eggs", true), item("Flour")]);
  });

  it("combines independent edits to the same recipe and retains the photo", () => {
    const original = recipe("Bread");
    const start = library({ recipes: [original] });
    const left = library({ recipes: [{ ...original, recipe: { ...original.recipe, description: "Sourdough" } }] });
    const right = library({ recipes: [{ ...original, recipe: { ...original.recipe, recipeIngredient: ["250 g Flour"] } }] });
    const merged = mergeCloudLibrary(start, left, right).recipes[0];
    expect(merged.recipe.description).toBe("Sourdough");
    expect(merged.recipe.recipeIngredient).toEqual(["250 g Flour"]);
    expect(merged.photo).toBe(original.photo);
  });

  it("applies remote shopping order and leaves lists managed by another provider untouched", () => {
    expect(mergeCloudShopping([item("A"), item("B")], [item("A", true), item("B")], [item("B"), item("A")]))
      .toEqual([item("B"), item("A", true)]);
    expect(mergeCloudLibrary(library(), library({ shopping: undefined }), library({ shopping: [item("A")] })).shopping)
      .toEqual([item("A")]);
  });

  it("uses the same stock order on both devices after independent additions", () => {
    const stock = (id: string) => ({ id, name: id, quantity: "1", location: "cupboard" as const, expires: "" });
    const start = library();
    const left = library({ kitchen: { ...start.kitchen, stock: [stock("Rice")] } });
    const right = library({ kitchen: { ...start.kitchen, stock: [stock("Flour")] } });
    const synced = mergeCloudLibrary(start, left, right);
    expect(synced.kitchen.stock.map(({ id }) => id)).toEqual(["Rice", "Flour"]);
    expect(mergeCloudLibrary(right, right, synced).kitchen.stock).toEqual(synced.kitchen.stock);
  });

  it("keeps running timer state and Pantry identifiers out of the private cloud document", () => {
    const data = emptyKitchen();
    data.stock = [{ id: "1", name: "Rice", quantity: "1", location: "cupboard", expires: "", pantry: { itemId: 1, listId: 1 } }];
    data.journals = { soup: { ...emptyJournal(), notes: "More salt", stepTimerStates: {}, stepTimers: [{ id: "step-0", step: 0, minutes: 5 }] } };
    const synced = cloudKitchen(data);
    expect(synced.stock[0]).not.toHaveProperty("pantry");
    expect(synced.journals.soup).not.toHaveProperty("stepTimerStates");
    expect(synced.journals.soup.notes).toBe("More salt");
    expect(synced.journals.soup.stepTimers?.[0].minutes).toBe(5);
  });

  it("does not erase an active timer when the other device removes its journal", () => {
    const data = emptyKitchen();
    const timer = { durationSeconds: 60, remainingSeconds: 60, endsAt: 12345, running: true };
    data.journals = { soup: { ...emptyJournal(), notes: "Removed remotely", stepTimerStates: { "step-0": timer } } };
    const merged = applyCloudKitchen(data, cloudKitchen(emptyKitchen()));
    expect(merged.journals.soup.stepTimerStates?.["step-0"]).toEqual(timer);
    expect(cloudKitchen(merged).journals).toEqual({});
  });

  it("rejects malformed or duplicate cloud recipes instead of accepting an empty library", () => {
    expect(() => parseCloudLibrary(JSON.stringify(library({ recipes: [recipe("Same"), recipe("Same")] })))).toThrow();
    expect(() => parseCloudLibrary(JSON.stringify({ schema: 1, recipes: [] }))).toThrow();
    expect(() => parseCloudLibrary(JSON.stringify(library({ recipes: [{ ...recipe("A"), photo: "../dir" }] })))).toThrow();
    expect(() => parseCloudLibrary(JSON.stringify({ ...library(), kitchen: {} }))).toThrow();
  });

  it("re-reads after a revision conflict and never uploads after the account stops being active", async () => {
    const local = library({ recipes: [recipe("A")] });
    const remote = library({ shopping: [item("B")] });
    const transport = {
      read: vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ data: remote, revision: "second" }),
      write: vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true),
    };
    const result = await exchangeCloudLibrary(transport, undefined, local, () => true);
    expect(result.shopping).toEqual([item("B")]);
    expect(transport.write.mock.calls.map(([, revision]) => revision)).toEqual([null, "second"]);
    const paused = { read: vi.fn(), write: vi.fn() };
    await expect(exchangeCloudLibrary(paused, undefined, local, () => false)).rejects.toThrow();
    expect(paused.write).not.toHaveBeenCalled();
  });

  it("avoids a second write when CloudKit already has the merged version", async () => {
    const data = library({ recipes: [recipe("Soup")] });
    data.kitchen.journals = { soup: emptyJournal(), bread: emptyJournal() };
    const remote = { ...data, kitchen: { ...data.kitchen, journals: { bread: emptyJournal(), soup: emptyJournal() } } };
    const transport = { read: vi.fn().mockResolvedValue({ data: remote, revision: "same" }), write: vi.fn() };
    expect(await exchangeCloudLibrary(transport, data, data, () => true)).toEqual(data);
    expect(transport.write).not.toHaveBeenCalled();
  });
});

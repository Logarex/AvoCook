import { describe, expect, it, vi } from "vitest";
import { parseAppLink } from "../features/linking/appLinks";
import { todayWidgetSnapshot } from "../features/kitchen/widgetSnapshot";
import { emptyKitchen } from "../features/kitchen/kitchen";
import { normalizeRecipe } from "../features/recipes/types";

vi.mock("react-native", () => ({ Platform: { OS: "ios" } }));
vi.mock("../features/kitchen/kitchenNative", () => ({ getKitchenNative: () => null }));

describe("avocook:// links", () => {
  it("opens recipes, today, stock and community screens", () => {
    expect(parseAppLink("avocook://recipe/12")).toEqual({ kind: "recipe", id: "12" });
    expect(parseAppLink("avocook://recipe/local%3Aabc")).toEqual({ kind: "recipe", id: "local:abc" });
    expect(parseAppLink("avocook://community/xyz")).toEqual({ kind: "community", id: "xyz" });
    expect(parseAppLink("AVOCOOK://today")).toEqual({ kind: "today" });
    expect(parseAppLink("avocook://stock/123")).toEqual({ kind: "stock" });
  });

  it("adds a trimmed, bounded item from Siri and ignores unrelated links", () => {
    expect(parseAppLink("avocook://shopping?add=%20%20Lait%20%20demi-%C3%A9cr%C3%A9m%C3%A9%20")).toEqual({ kind: "shopping", add: "Lait demi-écrémé" });
    expect(parseAppLink(`avocook://shopping?add=${"a".repeat(500)}`)).toEqual({ kind: "shopping", add: "a".repeat(200) });
    expect(parseAppLink("avocook://shopping?add=%20")).toEqual({ kind: "shopping" });
    expect(parseAppLink("avocook://dataUrl=avocookShareKey")).toBeNull();
    expect(parseAppLink("avocook://recipe/")).toBeNull();
    expect(parseAppLink("avocook://recipe/%E0%A4%A")).toBeNull();
    expect(parseAppLink("https://example.com/recipe/1")).toBeNull();
    expect(parseAppLink(null)).toBeNull();
  });
});

describe("Widget snapshot", () => {
  const labels = {
    title: "Today", noMeal: "-", planMeal: "Plan", upcoming: "Coming up", lunch: "Lunch", dinner: "Dinner",
    toUse: "Use soon", nothingToUse: "Nothing", shoppingTitle: "Shopping", shoppingCount: "2 items", shoppingDone: "Done",
    storesTitle: "Stores", cellarTitle: "Cellar", toOpen: "1 bottle", pairWith: "With", today: "Today", tomorrow: "Tomorrow",
    simple: "Simple meal", leftovers: "Leftovers", out: "Eating out",
    dueToday: "Today", dueTomorrow: "Tomorrow", dueIn: (days: number) => `In ${days} days`, weekday: () => "Wednesday",
  };
  const now = new Date("2026-11-01T09:00:00");
  const accent = { light: "#2F6F64", dark: "#83CFC1" };

  it("lists today's meals, the next days, food to use, shopping and a wine for dinner", () => {
    const data = {
      ...emptyKitchen(),
      meals: [
        { id: "d", date: "2026-11-01", slot: "dinner" as const, recipeId: "r1", servings: 2 },
        { id: "l", date: "2026-11-01", slot: "lunch" as const, recipeId: "", servings: 1, kind: "leftovers" as const },
        { id: "x", date: "2026-11-02", slot: "lunch" as const, recipeId: "r1", servings: 2 },
        { id: "y", date: "2026-11-04", slot: "dinner" as const, recipeId: "", servings: 2, kind: "simple" as const, title: "Soupe" },
        { id: "z", date: "2026-11-09", slot: "dinner" as const, recipeId: "r1", servings: 2 },
      ],
      stock: [
        { id: "a", name: "Yaourt", quantity: "", location: "fridge" as const, expires: "2026-11-03" },
        { id: "e", name: "Crème", quantity: "", location: "fridge" as const, expires: "2026-11-02" },
        { id: "b", name: "Riz", quantity: "", location: "cupboard" as const, expires: "2027-01-01" },
        { id: "c", name: "Lait", quantity: "", location: "fridge" as const, expires: "2026-10-30" },
      ],
      wines: [
        { id: "w", name: "Chablis", appellationId: "chablis", color: "white" as const, vintage: 2021, quantity: 2, addedAt: "2026-01-01",
          window: { from: 2023, peakFrom: 2024, peakUntil: 2028, until: 2030, source: "catalog" as const } },
      ],
    };
    const snapshot = todayWidgetSnapshot(
      data,
      [{ id: "r1", name: "**Saumon** au four", recipeIngredient: ["saumon", "crème"] }],
      [{ label: "Citrons", checked: false }, { label: "Beurre", checked: true }, { label: "Œufs", checked: false }],
      accent,
      labels,
      now,
    );
    expect(snapshot.meals).toEqual([
      { date: "2026-11-01", when: "Lunch", slot: "lunch", title: "Leftovers", recipeId: null },
      { date: "2026-11-01", when: "Dinner", slot: "dinner", title: "Saumon au four", recipeId: "r1", wine: { id: "w", name: "Chablis 2021", color: "white" } },
    ]);
    expect(snapshot.upcoming.map((meal) => meal.when)).toEqual(["Tomorrow · Lunch", "Wednesday · Dinner"]);
    expect(snapshot.upcoming.every((meal) => !meal.wine)).toBe(true);
    expect(snapshot.expiring).toEqual([{ name: "Crème", days: 1, due: "Tomorrow" }, { name: "Yaourt", days: 2, due: "In 2 days" }]);
    expect(snapshot).toMatchObject({ version: 2, date: "2026-11-01", shopping: 2, shoppingItems: ["Citrons", "Œufs"], expiringCount: 2, accent, cellar: { bottles: 2, toOpen: 2 } });
    expect(snapshot.labels).not.toHaveProperty("simple");
    expect(JSON.stringify(snapshot)).not.toMatch(/quantity|notes|price/);
  });
});

describe("Spotlight entries", () => {
  it("indexes only saved recipes with plain text and bounded keywords", async () => {
    const { spotlightEntries } = await import("../features/kitchen/appleIntegrations");
    const recipes = [
      normalizeRecipe({ id: "1", name: "*Tarte* aux pommes", description: "Dessert **facile**", keywords: "dessert, fruit", recipeCategory: "Desserts" }),
      normalizeRecipe({ id: null, name: "Brouillon" }),
    ];
    expect(spotlightEntries(recipes)).toEqual([
      { id: "1", title: "Tarte aux pommes", summary: "Dessert facile", keywords: ["dessert", "fruit", "Desserts"] },
    ]);
  });
});

import { emptyKitchen, parseKitchenData, mealRecipeId, type KitchenData, type Meal } from "./kitchen";
import { mergeSyncedKitchen } from "./kitchenSync";
import type { Recipe } from "../recipes/types";
import { markdownToPlainText } from "../markdown/markdown";

export type SharedMeal = Omit<Meal, "notes" | "recipeId" | "linkedRecipeId" | "sharedRecipeId" | "sharedRecipeName"> & { recipeId: string; recipeName?: string };
export type MealPlanConfig = { mode: "local" | "personal" } | { mode: "shared"; folder: string };
export type MealPlanDocument = { app: "AvoCook meal plan"; schema: 1; meals: SharedMeal[] };
export type MealPlanRemote = {
  getJsonWebDavVersioned(path: string): Promise<{ data: unknown; etag: string | null }>;
  putJsonWebDav(path: string, data: unknown, etag?: string | null): Promise<void>;
};

export function mealPlanPath(folder: string) {
  const clean = folder.trim().replace(/^\/+|\/+$/g, "");
  if (!clean || clean.length > 500 || clean.split("/").some((part) => !part || part === "." || part === ".." || /[\\\u0000-\u001f]/.test(part)) || /^[a-z][a-z\d+.-]*:/i.test(clean))
    throw new Error("Invalid planning folder");
  return `${clean}/meal-plan.json`;
}

export function parseMealPlanConfig(raw: string | null): MealPlanConfig | null {
  if (!raw) return null;
  const value = JSON.parse(raw) as MealPlanConfig;
  if (value?.mode === "local" || value?.mode === "personal") return { mode: value.mode };
  if (value?.mode === "shared" && typeof value.folder === "string") {
    return { mode: "shared", folder: mealPlanPath(value.folder).slice(0, -"/meal-plan.json".length) };
  }
  throw new Error("Invalid planning configuration");
}

/** Explicit whitelist: personal meal notes and the kitchen journal never leave the device. */
export function shareMeals(meals: Meal[], recipes: Recipe[], previous: SharedMeal[] = []): SharedMeal[] {
  return meals.map((meal) => {
    const recipe = recipes.find((item) => item.id === mealRecipeId(meal));
    const old = previous.find((item) => item.id === meal.id);
    const recipeName = recipe ? markdownToPlainText(recipe.name) : meal.sharedRecipeName || (mealRecipeId(meal) ? old?.recipeName : undefined);
    return {
      id: meal.id, date: meal.date, slot: meal.slot, servings: meal.servings,
      recipeId: mealRecipeId(meal) || meal.sharedRecipeId || "",
      ...(recipeName ? { recipeName } : {}),
      ...(meal.kind ? { kind: meal.kind } : {}),
      ...(meal.title || recipeName ? { title: meal.title || recipeName } : {}),
      ...(meal.ingredients ? { ingredients: meal.ingredients } : {}),
      ...(meal.completed !== undefined ? { completed: meal.completed } : {}),
    };
  });
}

export function readMealPlan(value: unknown): SharedMeal[] {
  const doc = value as Partial<MealPlanDocument> | null;
  if (doc?.app !== "AvoCook meal plan" || doc.schema !== 1 || !Array.isArray(doc.meals) || doc.meals.length > 10000)
    throw new Error("Invalid shared meal plan");
  const validated = parseKitchenData({ ...emptyKitchen(), meals: doc.meals }).meals;
  return shareMeals(validated.map((meal) => ({ ...meal, sharedRecipeId: meal.recipeId })), [], doc.meals).map((meal, index) => {
    const name = doc.meals![index].recipeName;
    if (name !== undefined && typeof name !== "string") throw new Error("Invalid shared recipe name");
    return { ...meal, ...(name ? { recipeName: name } : {}) };
  });
}

export function mergeMeals(base: SharedMeal[] | null, local: SharedMeal[], remote: SharedMeal[]) {
  const part = (meals: SharedMeal[]) => ({ meals, stock: [], journals: {} });
  return mergeSyncedKitchen(base ? part(base) : null, part(local), part(remote)).meals as SharedMeal[];
}

export function applySharedMeals(current: KitchenData, incoming: SharedMeal[], recipes: Recipe[]): KitchenData {
  return { ...current, meals: incoming.map((meal) => {
    const { recipeName: _name, ...shared } = meal;
    const own = current.meals.find((item) => item.id === meal.id);
    // Keep source metadata for resolving recipes without linking to a different
    // recipe which happens to have the same ID in another account.
    const recipe = recipes.find((item) => item.id === meal.recipeId && markdownToPlainText(item.name) === meal.recipeName);
    return { ...shared, recipeId: !meal.kind || meal.kind === "recipe" ? recipe?.id || "" : "",
      ...(meal.kind && meal.kind !== "recipe" && recipe?.id ? { linkedRecipeId: recipe.id } : {}),
      ...(meal.recipeName ? { sharedRecipeId: meal.recipeId, sharedRecipeName: meal.recipeName } : {}),
      ...(own?.notes !== undefined ? { notes: own.notes } : {}) };
  }) };
}

export async function syncMealPlan(remote: MealPlanRemote, folder: string, local: SharedMeal[], base: SharedMeal[] | null) {
  const path = mealPlanPath(folder);
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, etag } = await remote.getJsonWebDavVersioned(path);
    // An unshared/removed/renamed folder must never silently recreate a shared plan.
    if (data === null) throw new Error("Shared meal plan not found");
    if (!etag || /^W\//i.test(etag)) throw new Error("Shared meal plan needs a strong ETag");
    const theirs = readMealPlan(data);
    const merged = mergeMeals(base, local, theirs);
    if (JSON.stringify(merged) !== JSON.stringify(theirs)) {
      try {
        await remote.putJsonWebDav(path, { app: "AvoCook meal plan", schema: 1, meals: merged } satisfies MealPlanDocument, etag);
      } catch (error) {
        if (attempt < 2 && error && typeof error === "object" && "status" in error && error.status === 412) continue;
        throw error;
      }
    }
    return merged;
  }
  throw new Error("Concurrent planning changes");
}

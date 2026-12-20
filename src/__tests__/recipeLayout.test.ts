import { describe, expect, it, vi } from "vitest";
import { createRecipeEditorRows, groupIngredientIndexes, serializeRecipeEditorRows } from "../features/recipes/recipeLayout";
import { normalizeRecipe, toCookbookRecipe } from "../features/recipes/types";
import { scaleRecipeIngredients } from "../utils/servings";

vi.mock("../i18n", () => ({ default: { language: "en" } }));

function recipeWithLayout() {
  const { layout, ...lists } = serializeRecipeEditorRows(
    [
      { id: 1, text: "flour", quantity: "100 g", group: "Dough" },
      { id: 2, text: "", quantity: "1 cl" },
      { id: 3, text: "chocolate 70%", quantity: "50 g", group: "Sauce" },
      { id: 4, text: "salt", group: "dough" },
    ],
    [
      { id: 5, text: "", ingredients: [1] },
      { id: 6, text: "Mix", ingredients: [1, 2, 4], tools: [9] },
      { id: 7, text: "Melt", ingredients: [3] },
    ],
    [{ id: 8, text: "" }, { id: 9, text: "Whisk" }],
  );
  return normalizeRecipe({ ...lists, localMeta: { layout } });
}

describe("recipe layout", () => {
  it("round-trips through JSON while leaving Cookbook-compatible arrays intact", () => {
    const recipe = recipeWithLayout();
    expect(recipe.recipeIngredient).toEqual(["100 g flour", "50 g chocolate 70%", "salt"]);
    expect(recipe.recipeInstructions).toEqual(["Mix", "Melt"]);
    expect(recipe.tool).toEqual(["Whisk"]);
    expect(recipe.localMeta?.layout?.steps).toEqual([
      { ingredients: [0, 2], tools: [0] },
      { ingredients: [1], tools: [] },
    ]);
    expect(toCookbookRecipe(recipe)).not.toHaveProperty("localMeta");
    expect(normalizeRecipe(JSON.parse(JSON.stringify(recipe)))).toEqual(recipe);
    let id = 0;
    const reopened = createRecipeEditorRows(recipe, () => ++id);
    const { layout, ...lists } = serializeRecipeEditorRows(reopened.ingredients, reopened.steps, reopened.tools);
    expect(normalizeRecipe({ ...recipe, ...lists, localMeta: { layout } })).toEqual(recipe);
  });

  it("preserves links to unique unchanged lines after external edits and drops stale links", () => {
    const recipe = recipeWithLayout();
    const synced = normalizeRecipe({
      ...recipe,
      recipeIngredient: ["salt", "150 g flour", "50 g chocolate 70%"],
      recipeInstructions: ["Melt", "Mix"],
      tool: ["Fork"],
    });
    expect(synced.localMeta?.layout?.ingredients.map((item) => item?.group ?? null)).toEqual(["dough", null, "Sauce"]);
    expect(synced.localMeta?.layout?.steps).toEqual([
      { ingredients: [2], tools: [] },
      { ingredients: [0], tools: [] },
    ]);
  });

  it("drops ambiguous links when an external edit inserts an identical line", () => {
    const recipe = recipeWithLayout();
    const synced = normalizeRecipe({ ...recipe, recipeIngredient: [...recipe.recipeIngredient, "100 g flour"] });
    expect(synced.localMeta?.layout?.steps[0]).toEqual({ ingredients: [2], tools: [0] });
  });

  it("scales quantities without modifying names and keeps group indexes tied to the original recipe", () => {
    const recipe = recipeWithLayout();
    expect(scaleRecipeIngredients(recipe, 2)).toEqual(["200 g flour", "100 g chocolate 70%", "salt"]);
    expect(groupIngredientIndexes(recipe.recipeIngredient, recipe.localMeta?.layout?.ingredients)).toEqual([
      { label: "Dough", indexes: [0, 2] }, { label: "Sauce", indexes: [1] },
    ]);
    const legacy = normalizeRecipe({ recipeIngredient: ["2 eggs", "salt"] });
    expect(scaleRecipeIngredients(legacy, 2)).toEqual(["4 eggs", "salt"]);
    expect(legacy.localMeta).toBeUndefined();
  });
});

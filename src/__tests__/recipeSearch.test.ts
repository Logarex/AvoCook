import { expect, it } from "vitest";
import { createRecipeSearchIndex, searchRecipeIndex } from "../screens/recipeList/recipeListHelpers";
import { normalizeRecipe } from "../features/recipes/types";

it("finds accented Markdown titles and ingredients, ranks titles first and keeps category filtering", () => {
  const recipes = [
    normalizeRecipe({ id: "ingredient", name: "Crème", recipeIngredient: ["pâte de noisette"], recipeCategory: "Dessert" }),
    normalizeRecipe({ id: "contains", name: "Tarte et pâte", recipeCategory: "Dessert" }),
    normalizeRecipe({ id: "prefix", name: "Pâte brisée", recipeCategory: "Base" }),
    normalizeRecipe({ id: "exact", name: "**Pâte**", recipeCategory: "Base" }),
  ];
  const index = createRecipeSearchIndex(recipes);
  expect(searchRecipeIndex(index, "pate", null).map((recipe) => recipe.id)).toEqual(["exact", "prefix", "contains", "ingredient"]);
  expect(searchRecipeIndex(index, "pate", "Dessert").map((recipe) => recipe.id)).toEqual(["contains", "ingredient"]);
  expect(searchRecipeIndex(index, "noisette", null).map((recipe) => recipe.id)).toEqual(["ingredient"]);
  expect(searchRecipeIndex(index, "absent", null)).toEqual([]);
  expect(recipes[0].id).toBe("ingredient");
});

it("retains alphabetical ordering across repeated searches and supports uncategorized recipes", () => {
  const index = createRecipeSearchIndex([
    normalizeRecipe({ id: "z", name: "Zeste", recipeInstructions: ["Ajouter du citron"] }),
    normalizeRecipe({ id: "a", name: "Abricot", recipeCategory: "Dessert" }),
  ]);
  expect(searchRecipeIndex(index, "citron", "").map((recipe) => recipe.id)).toEqual(["z"]);
  expect(searchRecipeIndex(index, "", null).map((recipe) => recipe.id)).toEqual(["a", "z"]);
});

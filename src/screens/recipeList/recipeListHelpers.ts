import { markdownToPlainText } from "../../features/markdown/markdown";
import type { RecipePrintLabels } from "../../features/recipes/recipeSharing";
import type { Recipe } from "../../features/recipes/types";

export function isUserDismissedShareOrPrint(error: unknown) {
  if (!(error instanceof Error)) {
    return false;
  }

  return /printing did not complete|cancel|dismiss|abort/i.test(error.message);
}

export function getPrintLabels(t: (key: string) => string): RecipePrintLabels {
  return {
    appName: "AvoCook",
    calories: t("editor.caloriesKcal"),
    category: t("recipes.category"),
    cookTime: t("recipes.cookTime"),
    carbs: t("editor.carbsGrams"),
    fat: t("editor.fatGrams"),
    fiber: t("editor.fiberGrams"),
    ingredients: t("recipes.ingredients"),
    instructions: t("recipes.instructions"),
    keywords: t("recipes.share.keywords"),
    nutrition: t("recipes.nutrition"),
    nutriScore: "Nutri-Score",
    prepTime: t("recipes.prepTime"),
    protein: t("editor.proteinGrams"),
    saturatedFat: t("editor.saturatedFatGrams"),
    servingSize: t("recipes.share.servingSize"),
    source: t("recipes.source"),
    sodium: t("editor.sodiumMg"),
    sugar: t("editor.sugarGrams"),
    tools: t("recipes.tools"),
    totalTime: t("recipes.totalTime"),
    yield: t("recipes.yield"),
  };
}

export function safeTranslation(value: string, fallback: string) {
  return value.includes(".") ? fallback : value;
}

export function getRecipeSearchText(recipe: Recipe) {
  return [
    recipe.name,
    recipe.description,
    recipe.recipeCategory,
    recipe.keywords,
    recipe.recipeIngredient.join(" "),
    recipe.recipeInstructions.join(" "),
    recipe.tool.join(" "),
  ].join(" ");
}

export function getRecipeSearchScore(recipe: Recipe, normalizedQuery: string) {
  const normalizedName = normalizeSearchText(recipe.name);
  if (normalizedName === normalizedQuery) {
    return 0;
  }
  if (normalizedName.startsWith(normalizedQuery)) {
    return 1;
  }
  if (normalizedName.includes(normalizedQuery)) {
    return 2;
  }
  return 3;
}

export function normalizeSearchText(value: string) {
  return markdownToPlainText(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function getRecipeAlphabetLetter(name: string): string {
  let first = markdownToPlainText(name).charAt(0).toUpperCase();
  if (first === "Œ") first = "O";
  if (first === "Æ") first = "A";
  const letter = first.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return letter >= "A" && letter <= "Z" ? letter : "#";
}


export type RecipeSearchEntry = { recipe: Recipe; name: string; title: string; text: string };

/** Normalize Markdown and accents once per recipe change, rather than on every keystroke. */
export function createRecipeSearchIndex(recipes: Recipe[]): RecipeSearchEntry[] {
  return recipes.map((recipe) => ({
    recipe,
    name: normalizeSearchText(recipe.name),
    title: markdownToPlainText(recipe.name),
    text: normalizeSearchText(getRecipeSearchText(recipe)),
  })).sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: "base" }));
}

export function searchRecipeIndex(index: RecipeSearchEntry[], query: string, category: string | null): Recipe[] {
  const normalizedQuery = normalizeSearchText(query);
  const matches = index.filter(({ recipe, text }) => {
    const recipeCategory = recipe.recipeCategory.trim();
    return (category === null || (category === "" ? !recipeCategory : recipeCategory === category)) &&
      (!normalizedQuery || text.includes(normalizedQuery));
  });
  if (normalizedQuery) {
    const score = (name: string) => name === normalizedQuery ? 0 : name.startsWith(normalizedQuery) ? 1 : name.includes(normalizedQuery) ? 2 : 3;
    matches.sort((a, b) => score(a.name) - score(b.name));
  }
  return matches.map(({ recipe }) => recipe);
}

import { trimMarkdownText } from "../markdown/markdown";
import type { Recipe } from "./types";

type IngredientDetails = { name: string; quantity: string; group: string };
type StepLinks = { ingredients: number[]; tools: number[] };

export type RecipeLayout = {
  ingredients: (IngredientDetails | null)[];
  steps: (StepLinks | null)[];
  source: { ingredients: string[]; tools: string[]; steps: string[] };
};

export type RecipeEditorRow = { id: number; text: string };
export type IngredientEditorRow = RecipeEditorRow & { quantity?: string; group?: string };
export type StepEditorRow = RecipeEditorRow & { ingredients?: number[]; tools?: number[] };

export function ingredientLine(name: string, quantity: string) {
  return [quantity.trim(), name].filter(Boolean).join(" ");
}

export function getRecipeLayout(recipe: Recipe) {
  return normalizeRecipeLayout(recipe.localMeta?.layout, recipe);
}

export function normalizeRecipeLayout(value: unknown, recipe: Pick<Recipe, "recipeIngredient" | "tool" | "recipeInstructions">): RecipeLayout | undefined {
  if (!value || typeof value !== "object") return;
  const layout = value as Partial<RecipeLayout>;
  if (!layout.source) return;
  const source = {
    ingredients: recipe.recipeIngredient,
    tools: recipe.tool,
    steps: recipe.recipeInstructions,
  };
  const ingredientIndexes = matchRecipeLines(layout.source.ingredients, source.ingredients);
  const toolIndexes = matchRecipeLines(layout.source.tools, source.tools);
  const stepIndexes = matchRecipeLines(layout.source.steps, source.steps);
  const oldIngredients = Array.isArray(layout.ingredients) ? layout.ingredients : [];
  const oldSteps = Array.isArray(layout.steps) ? layout.steps : [];
  const ingredients = Array<IngredientDetails | null>(source.ingredients.length).fill(null);
  ingredientIndexes.forEach((index, oldIndex) => {
    const item = oldIngredients[oldIndex];
    if (typeof item?.name !== "string" || typeof item.quantity !== "string" || typeof item.group !== "string") return;
    const name = trimMarkdownText(item.name);
    const quantity = item.quantity.trim();
    const group = item.group.trim();
    if (name.trim() && (quantity || group) && ingredientLine(name, quantity) === source.ingredients[index]) {
      ingredients[index] = { name, quantity, group };
    }
  });
  const steps = Array<StepLinks | null>(source.steps.length).fill(null);
  stepIndexes.forEach((index, oldIndex) => {
    const links = oldSteps[oldIndex];
    const ingredients = remapIndexes(links?.ingredients, ingredientIndexes);
    const tools = remapIndexes(links?.tools, toolIndexes);
    if (ingredients.length || tools.length) steps[index] = { ingredients, tools };
  });
  return ingredients.some(Boolean) || steps.some(Boolean) ? { source, ingredients, steps } : undefined;
}

function matchRecipeLines(snapshot: unknown, current: string[]) {
  const indexes = new Map<number, number>();
  if (!Array.isArray(snapshot)) return indexes;
  if (snapshot.length === current.length && current.every((line, index) => line === snapshot[index])) {
    current.forEach((_, index) => indexes.set(index, index));
    return indexes;
  }
  // Cookbook exposes plain arrays. After an external edit, keep links for
  // exact, unique matches and drop ambiguous matches between duplicate lines.
  const uniqueIndexes = (lines: unknown[]) => {
    const result = new Map<string, number>();
    lines.forEach((line, index) => {
      if (typeof line === "string") result.set(line, result.has(line) ? -1 : index);
    });
    return result;
  };
  const oldLines = uniqueIndexes(snapshot);
  const newLines = uniqueIndexes(current);
  oldLines.forEach((oldIndex, line) => {
    const index = newLines.get(line);
    if (oldIndex >= 0 && index !== undefined && index >= 0) indexes.set(oldIndex, index);
  });
  return indexes;
}

function remapIndexes(value: unknown, indexes: Map<number, number>) {
  if (!Array.isArray(value)) return [];
  const mapped = new Set<number>();
  for (const oldIndex of value) {
    const index = indexes.get(oldIndex);
    if (index !== undefined) mapped.add(index);
  }
  return [...mapped];
}

export function createRecipeEditorRows(recipe: Recipe, nextId: () => number): {
  ingredients: IngredientEditorRow[]; steps: StepEditorRow[]; tools: RecipeEditorRow[];
} {
  const layout = getRecipeLayout(recipe);
  const ingredients: IngredientEditorRow[] = recipe.recipeIngredient.map((text, index) => {
    const details = layout?.ingredients[index];
    return { id: nextId(), text: details?.name ?? text, quantity: details?.quantity, group: details?.group };
  });
  const tools = recipe.tool.map((text) => ({ id: nextId(), text }));
  const steps: StepEditorRow[] = recipe.recipeInstructions.map((text, index) => {
    const links = layout?.steps[index];
    return {
      id: nextId(), text,
      ingredients: links?.ingredients.map((item) => ingredients[item].id),
      tools: links?.tools.map((item) => tools[item].id),
    };
  });
  const withBlank = <T extends RecipeEditorRow>(rows: T[]): (T | RecipeEditorRow)[] =>
    rows.length ? rows : [{ id: nextId(), text: "" }];
  return {
    ingredients: withBlank(ingredients),
    steps: withBlank(steps),
    tools: withBlank(tools),
  };
}

export function serializeRecipeEditorRows(ingredients: IngredientEditorRow[], steps: StepEditorRow[], tools: RecipeEditorRow[]) {
  const clean = <T extends RecipeEditorRow>(rows: T[]) => rows.flatMap((row) => {
    const text = trimMarkdownText(row.text);
    return text.trim() ? [{ ...row, text }] : [];
  });
  const ingredientRows = clean(ingredients);
  const stepRows = clean(steps);
  const toolRows = clean(tools);
  const source = {
    ingredients: ingredientRows.map((row) => ingredientLine(row.text, row.quantity ?? "")),
    steps: stepRows.map((row) => row.text),
    tools: toolRows.map((row) => row.text),
  };
  const ingredientIndexes = new Map(ingredientRows.map((row, index) => [row.id, index]));
  const toolIndexes = new Map(toolRows.map((row, index) => [row.id, index]));
  const layout: RecipeLayout = {
    source,
    ingredients: ingredientRows.map(({ text, quantity = "", group = "" }) => ({ name: text, quantity, group })),
    steps: stepRows.map((row) => ({
      ingredients: remapIndexes(row.ingredients, ingredientIndexes),
      tools: remapIndexes(row.tools, toolIndexes),
    })),
  };
  return { recipeIngredient: source.ingredients, recipeInstructions: source.steps, tool: source.tools, layout };
}

export function groupIngredientIndexes(items: readonly string[], details?: RecipeLayout["ingredients"]) {
  const groups = new Map<string, { label: string; indexes: number[] }>();
  items.forEach((_, index) => {
    const label = details?.[index]?.group ?? "";
    const key = label.normalize("NFC").toLowerCase();
    const group = groups.get(key) ?? { label, indexes: [] };
    group.indexes.push(index);
    groups.set(key, group);
  });
  return [...groups.values()];
}

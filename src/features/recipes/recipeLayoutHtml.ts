import { renderMarkdownHtml } from "../markdown/markdown";
import { groupIngredientIndexes } from "./recipeLayout";
import type { Recipe } from "./types";

export function renderIngredientLists(recipe: Recipe) {
  const groups = groupIngredientIndexes(recipe.recipeIngredient, recipe.localMeta?.layout?.ingredients);
  return groups.map(({ label, indexes }) => {
    const heading = label ? `<h3>${renderMarkdownHtml(label, true)}</h3>` : "";
    return `${heading}<ul>${indexes.map((index) => `<li>${renderMarkdownHtml(recipe.recipeIngredient[index])}</li>`).join("")}</ul>`;
  }).join("");
}

export function renderInstructionItems(recipe: Recipe) {
  return recipe.recipeInstructions.map((step, index) => {
    const links = recipe.localMeta?.layout?.steps[index];
    const labels = links ? [
      ...links.ingredients.map((item) => recipe.recipeIngredient[item]),
      ...links.tools.map((item) => recipe.tool[item]),
    ] : [];
    const tags = labels.length ? `<div class="step-tags">${labels.map((label) =>
      `<span>${renderMarkdownHtml(label, true)}</span>`).join("")}</div>` : "";
    return `<li>${renderMarkdownHtml(step)}${tags}</li>`;
  }).join("");
}

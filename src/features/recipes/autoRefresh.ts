export const RECIPE_AUTO_REFRESH_OPTIONS = ["off", "1", "5", "15", "30"] as const;

export type RecipeAutoRefresh = (typeof RECIPE_AUTO_REFRESH_OPTIONS)[number];

export const DEFAULT_RECIPE_AUTO_REFRESH: RecipeAutoRefresh = "1";

export function isRecipeAutoRefresh(value: unknown): value is RecipeAutoRefresh {
  return typeof value === "string" &&
    (RECIPE_AUTO_REFRESH_OPTIONS as readonly string[]).includes(value);
}

/** Interval between automatic Nextcloud recipe syncs, or null when only manual refresh is allowed. */
export function recipeAutoRefreshIntervalMs(value: RecipeAutoRefresh): number | null {
  if (value === "off") return null;
  return Number(value) * 60_000;
}

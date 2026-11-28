import { describe, expect, it } from "vitest";
import {
  DEFAULT_RECIPE_AUTO_REFRESH,
  RECIPE_AUTO_REFRESH_OPTIONS,
  isRecipeAutoRefresh,
  recipeAutoRefreshIntervalMs
} from "../features/recipes/autoRefresh";

describe("recipe auto refresh setting", () => {
  it("keeps the historical one-minute interval as the default", () => {
    expect(recipeAutoRefreshIntervalMs(DEFAULT_RECIPE_AUTO_REFRESH)).toBe(60_000);
  });

  it("maps every option to minutes and disables the timer for off", () => {
    expect(recipeAutoRefreshIntervalMs("off")).toBeNull();
    for (const option of RECIPE_AUTO_REFRESH_OPTIONS.filter((value) => value !== "off")) {
      expect(recipeAutoRefreshIntervalMs(option)).toBe(Number(option) * 60_000);
    }
  });

  it("rejects stored values that are not a known option", () => {
    expect(isRecipeAutoRefresh("5")).toBe(true);
    expect(isRecipeAutoRefresh("off")).toBe(true);
    for (const invalid of ["2", "", "true", null, undefined, 5]) {
      expect(isRecipeAutoRefresh(invalid)).toBe(false);
    }
  });
});

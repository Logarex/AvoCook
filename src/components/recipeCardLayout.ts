export function getRecipeCardHeight(fontScale: number) {
  return Math.max(132, Math.ceil(80 * fontScale + 44));
}

/** Grid tile: the drawn dish or photo, then two lines of name and one of details. */
export const RECIPE_TILE_ART_HEIGHT = 120;
export function getRecipeTileHeight(fontScale: number) {
  return RECIPE_TILE_ART_HEIGHT + Math.ceil(62 * fontScale + 20);
}

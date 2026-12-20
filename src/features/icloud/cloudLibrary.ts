import { emptyJournal, parseKitchenData, type KitchenData } from "../kitchen/kitchen";
import { applySyncedKitchen, mergeSyncedKitchen, syncedPart, type SyncedKitchen } from "../kitchen/kitchenSync";
import { normalizeRecipe, type Recipe } from "../recipes/types";
import { normalizeShoppingListItems, type ShoppingListItem } from "../shopping/shoppingList";

export type CloudRecipe = { id: string; recipe: Recipe; photo?: string };
export type CloudKitchen = SyncedKitchen & Pick<KitchenData, "remindersEnabled" | "cellarRemindersEnabled" | "shoppingGroupId">;
export type CloudPreferences = { shoppingNotifications: boolean; backupReminders: boolean };
export type CloudLibrary = {
  schema: 1;
  recipes: CloudRecipe[];
  categories: string[];
  favorites: string[];
  hiddenCategories: string[];
  kitchen: CloudKitchen;
  shopping?: ShoppingListItem[];
  preferences: CloudPreferences;
};

export const photoNamePattern = /^image-[0-9a-f]{64}\.(jpg|jpeg|png|heic|webp|gif)$/;

export function sameCloudValue(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (Array.isArray(left) || Array.isArray(right)) {
    return Array.isArray(left) && Array.isArray(right) && left.length === right.length &&
      left.every((value, index) => sameCloudValue(value, right[index]));
  }
  if (!object(left) || !object(right)) return false;
  const keys = Object.keys(left).filter((key) => left[key] !== undefined);
  return keys.length === Object.keys(right).filter((key) => right[key] !== undefined).length &&
    keys.every((key) => Object.hasOwn(right, key) && sameCloudValue(left[key], right[key]));
}

export function mergeCloudValue<T>(base: T | undefined, local: T, remote: T): T {
  return sameCloudValue(local, base) ? remote : local;
}

export function cloudKitchen(data: KitchenData): CloudKitchen {
  const part = syncedPart(data);
  const journals = Object.fromEntries(Object.entries(part.journals).filter(([id, journal]) =>
    !data.journals[id]?.stepTimerStates || !sameCloudValue(journal, emptyJournal())
  ));
  return {
    ...part,
    journals,
    // These are links to another provider's inventories, not personal stock.
    stock: part.stock.map(({ pantry: _link, ...item }) => item),
    remindersEnabled: data.remindersEnabled ?? true,
    cellarRemindersEnabled: data.cellarRemindersEnabled ?? true,
    shoppingGroupId: data.shoppingGroupId,
  };
}

function mergeById<T extends { id: string }>(
  base: T[] | undefined,
  local: T[],
  remote: T[],
  combine: (before: T | undefined, left: T | undefined, right: T | undefined) => T | undefined,
) {
  const left = new Map(local.map((item) => [item.id, item]));
  const right = new Map(remote.map((item) => [item.id, item]));
  const previous = new Map(base?.map((item) => [item.id, item]));
  const order = mergeCloudValue(base && [...previous.keys()], [...left.keys()], [...right.keys()]);
  return [...new Set([...order, ...left.keys(), ...right.keys()])].flatMap((id) => {
    const value = combine(previous.get(id), left.get(id), right.get(id));
    return value ? [value] : [];
  });
}

function mergeItemFields<T extends object>(base: T | undefined, local: T | undefined, remote: T | undefined): T | undefined {
  if (!local || !remote) return mergeCloudValue(base, local, remote);
  return Object.fromEntries([...new Set([...Object.keys(local), ...Object.keys(remote), ...Object.keys(base ?? {})])].map((key) => {
    const field = key as keyof T;
    return [field, mergeCloudValue(base?.[field], local[field], remote[field])];
  })) as T;
}

function mergeCloudRecipe(base: CloudRecipe | undefined, local: CloudRecipe | undefined, remote: CloudRecipe | undefined) {
  if (!local || !remote) return mergeCloudValue(base, local, remote);
  const fields = mergeItemFields(base?.recipe, local.recipe, remote.recipe)!;
  const recipe = normalizeRecipe({
    ...fields,
    localMeta: mergeItemFields(base?.recipe.localMeta, local.recipe.localMeta, remote.recipe.localMeta),
  });
  const photo = recipe.localMeta?.imageRemoved || recipe.image
    ? undefined : mergeCloudValue(base?.photo, local.photo, remote.photo);
  return { id: local.id, recipe, photo };
}

export function mergeCloudNames(base: string[] | undefined, local: string[], remote: string[]) {
  const before = new Set(base);
  const left = new Set(local);
  const right = new Set(remote);
  return [...new Set([...local, ...remote])].filter((value) =>
    mergeCloudValue(before.has(value), left.has(value), right.has(value))
  ).sort();
}

export function mergeCloudShopping(base: ShoppingListItem[] | undefined, local: ShoppingListItem[], remote: ShoppingListItem[]) {
  return mergeById(base, local, remote, mergeItemFields);
}

function orderCloudKitchenList<T extends { id: string }>(
  base: T[] | undefined, local: T[] | undefined, remote: T[] | undefined, merged: T[],
): T[] {
  const ids = (items: T[] | undefined) => items?.map(({ id }) => id) ?? [];
  const order = base ? mergeCloudValue(ids(base), ids(local), ids(remote)) : ids(remote);
  const rows = new Map(merged.map((item) => [item.id, item]));
  return [...new Set([...order, ...rows.keys()])].flatMap((id) => {
    const item = rows.get(id);
    return item ? [item] : [];
  });
}

export function mergeCloudKitchen(base: CloudKitchen | undefined, local: CloudKitchen, remote: CloudKitchen): CloudKitchen {
  const merged = mergeSyncedKitchen(base ?? null, local, remote);
  return {
    ...merged,
    meals: orderCloudKitchenList(base?.meals, local.meals, remote.meals, merged.meals),
    stock: orderCloudKitchenList(base?.stock, local.stock, remote.stock, merged.stock),
    ...(merged.menus && { menus: orderCloudKitchenList(base?.menus, local.menus, remote.menus, merged.menus) }),
    ...(merged.wines && { wines: orderCloudKitchenList(base?.wines, local.wines, remote.wines, merged.wines) }),
    ...(merged.wineMoves && { wineMoves: orderCloudKitchenList(base?.wineMoves, local.wineMoves, remote.wineMoves, merged.wineMoves) }),
    remindersEnabled: mergeCloudValue(base?.remindersEnabled ?? true, local.remindersEnabled, remote.remindersEnabled),
    cellarRemindersEnabled: mergeCloudValue(base?.cellarRemindersEnabled ?? true, local.cellarRemindersEnabled, remote.cellarRemindersEnabled),
    shoppingGroupId: !base?.shoppingGroupId ? remote.shoppingGroupId ?? local.shoppingGroupId :
      mergeCloudValue(base.shoppingGroupId, local.shoppingGroupId, remote.shoppingGroupId),
  };
}

export function applyCloudKitchen(data: KitchenData, synced: CloudKitchen): KitchenData {
  const next = applySyncedKitchen(data, synced);
  const journals = { ...next.journals };
  for (const [id, journal] of Object.entries(data.journals)) {
    if (!Object.hasOwn(journals, id) && journal.stepTimerStates && Object.keys(journal.stepTimerStates).length) {
      journals[id] = { ...emptyJournal(), stepTimerStates: journal.stepTimerStates };
    }
  }
  const pantryLinks = new Map(data.stock.filter(({ pantry }) => pantry).map(({ id, pantry }) => [id, pantry]));
  return {
    ...next,
    journals,
    stock: next.stock.map((item) => pantryLinks.has(item.id)
      ? { ...item, pantry: pantryLinks.get(item.id) }
      : item),
    remindersEnabled: synced.remindersEnabled,
    cellarRemindersEnabled: synced.cellarRemindersEnabled,
    shoppingGroupId: synced.shoppingGroupId ?? data.shoppingGroupId,
  };
}

export function mergeCloudPreferences(base: CloudPreferences | undefined, local: CloudPreferences, remote: CloudPreferences): CloudPreferences {
  return {
    shoppingNotifications: mergeCloudValue(base?.shoppingNotifications ?? true, local.shoppingNotifications, remote.shoppingNotifications),
    backupReminders: mergeCloudValue(base?.backupReminders ?? true, local.backupReminders, remote.backupReminders),
  };
}

export function mergeCloudLibrary(base: CloudLibrary | undefined, local: CloudLibrary, remote: CloudLibrary): CloudLibrary {
  return {
    schema: 1,
    recipes: mergeById(base?.recipes, local.recipes, remote.recipes, mergeCloudRecipe)
      .sort((left, right) => left.id.localeCompare(right.id)),
    categories: mergeCloudNames(base?.categories, local.categories, remote.categories),
    favorites: mergeCloudNames(base?.favorites, local.favorites, remote.favorites),
    hiddenCategories: mergeCloudNames(base?.hiddenCategories, local.hiddenCategories, remote.hiddenCategories),
    kitchen: mergeCloudKitchen(base?.kitchen, local.kitchen, remote.kitchen),
    shopping: local.shopping && remote.shopping
      ? mergeCloudShopping(base?.shopping, local.shopping, remote.shopping)
      : local.shopping ?? remote.shopping,
    preferences: mergeCloudPreferences(base?.preferences, local.preferences, remote.preferences),
  };
}

function object(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function stringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

export function parseCloudLibrary(contents: string): CloudLibrary {
  const data: unknown = JSON.parse(contents);
  if (!object(data) || data.schema !== 1 || !Array.isArray(data.recipes) ||
      !stringList(data.categories) || !stringList(data.favorites) || !stringList(data.hiddenCategories) ||
      !object(data.kitchen) || !object(data.preferences) ||
      !Array.isArray(data.kitchen.meals) || !Array.isArray(data.kitchen.stock) || !object(data.kitchen.journals) ||
      typeof data.kitchen.remindersEnabled !== "boolean" || typeof data.kitchen.cellarRemindersEnabled !== "boolean" ||
      typeof data.preferences.shoppingNotifications !== "boolean" ||
      typeof data.preferences.backupReminders !== "boolean") {
    throw new Error("Unreadable iCloud library");
  }

  const recipeIds = new Set<string>();
  const recipes = data.recipes.map((entry: unknown): CloudRecipe => {
    if (!object(entry) || typeof entry.id !== "string" || !entry.id || recipeIds.has(entry.id) ||
        !object(entry.recipe) || entry.recipe.id !== entry.id || typeof entry.recipe.name !== "string" ||
        !stringList(entry.recipe.recipeIngredient) || !stringList(entry.recipe.recipeInstructions) ||
        !stringList(entry.recipe.tool) ||
        (entry.photo !== undefined && (typeof entry.photo !== "string" || !photoNamePattern.test(entry.photo)))) {
      throw new Error("Unreadable iCloud recipe");
    }
    recipeIds.add(entry.id);
    return { id: entry.id, recipe: normalizeRecipe(entry.recipe as Partial<Recipe>), photo: entry.photo };
  });
  const shopping = data.shopping === undefined ? undefined : normalizeShoppingListItems(data.shopping);
  if (shopping && (!Array.isArray(data.shopping) || shopping.length !== data.shopping.length ||
      new Set(shopping.map((item) => item.id)).size !== shopping.length)) {
    throw new Error("Unreadable iCloud shopping list");
  }
  return {
    schema: 1,
    recipes,
    categories: data.categories,
    favorites: data.favorites,
    hiddenCategories: data.hiddenCategories,
    kitchen: cloudKitchen(parseKitchenData({ ...data.kitchen, version: 1 })),
    shopping,
    preferences: {
      shoppingNotifications: data.preferences.shoppingNotifications,
      backupReminders: data.preferences.backupReminders,
    },
  };
}

export type CloudTransport = {
  read: () => Promise<{ data: CloudLibrary; revision: string } | null>;
  write: (data: CloudLibrary, revision: string | null) => Promise<boolean>;
};

export async function exchangeCloudLibrary(
  transport: CloudTransport,
  base: CloudLibrary | undefined,
  local: CloudLibrary,
  active: () => boolean,
) {
  for (let attempt = 0; attempt < 3 && active(); attempt++) {
    const current = await transport.read();
    if (!active()) break;
    const merged = current ? mergeCloudLibrary(base, local, current.data) : local;
    if (current && sameCloudValue(current.data, merged)) return merged;
    if (await transport.write(merged, current?.revision ?? null)) {
      if (active()) return merged;
      break;
    }
  }
  throw new Error("iCloud synchronization did not finish");
}

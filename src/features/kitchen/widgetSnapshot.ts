import { localDate, mealRecipeId, shiftDate, type KitchenData, type Meal } from "./kitchen";
import type { Recipe } from "../recipes/types";
import { markdownToPlainText } from "../markdown/markdown";
import { winesToOpen, wineTitle } from "../cellar/cellar";
import { dishFeatures, pairWines } from "../cellar/pairing";

/** Texts already translated by the app: the widget only displays them. */
export type WidgetLabels = {
  title: string;
  noMeal: string;
  planMeal: string;
  upcoming: string;
  lunch: string;
  dinner: string;
  toUse: string;
  nothingToUse: string;
  shoppingTitle: string;
  shoppingCount: string;
  shoppingDone: string;
  storesTitle: string;
  cellarTitle: string;
  toOpen: string;
  pairWith: string;
  today: string;
  tomorrow: string;
};

type MealLabels = { simple: string; leftovers: string; out: string };
type DayLabels = { dueToday: string; dueTomorrow: string; dueIn: (days: number) => string; weekday: (date: string) => string };

export type WidgetMeal = {
  date: string;
  /** "Lunch", "Tomorrow · Dinner"… ready to show. */
  when: string;
  slot: "lunch" | "dinner";
  title: string;
  recipeId: string | null;
  wine?: { id: string; name: string; color: string };
};

export type WidgetSnapshot = {
  version: 2;
  date: string;
  meals: WidgetMeal[];
  upcoming: WidgetMeal[];
  expiring: { name: string; days: number; due: string }[];
  expiringCount: number;
  shopping: number;
  shoppingItems: string[];
  cellar: { bottles: number; toOpen: number; names: string[] };
  accent: { light: string; dark: string };
  labels: WidgetLabels;
};

const MAX_TEXT = 80;
const clean = (value: string, max = MAX_TEXT) => markdownToPlainText(value).replace(/\s+/g, " ").trim().slice(0, max);

/**
 * Small, privacy-light summary read by the iOS widgets from the App Group:
 * no quantities, notes, prices or account details, only what the widgets show.
 */
export function todayWidgetSnapshot(
  data: KitchenData,
  recipes: (Pick<Recipe, "id" | "name"> & Partial<Pick<Recipe, "recipeIngredient" | "recipeCategory" | "keywords">>)[],
  shopping: { label: string; checked: boolean }[],
  accent: { light: string; dark: string },
  labels: WidgetLabels & MealLabels & DayLabels,
  now = new Date(),
): WidgetSnapshot {
  const today = localDate(now);
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const wines = data.wines ?? [];
  const slotLabel = (slot: Meal["slot"]) => (slot === "lunch" ? labels.lunch : labels.dinner);
  const order = (a: Meal, b: Meal) => a.date.localeCompare(b.date) || (a.slot === b.slot ? 0 : a.slot === "lunch" ? -1 : 1);

  const toWidgetMeal = (meal: Meal, withWine: boolean): WidgetMeal => {
    const recipeId = mealRecipeId(meal) || null;
    const recipe = recipeId ? byId.get(recipeId) : undefined;
    const title =
      meal.title?.trim() ||
      (recipe ? recipe.name : undefined) ||
      (meal.kind === "leftovers" ? labels.leftovers : meal.kind === "out" ? labels.out : labels.simple);
    const day = meal.date === today ? "" : meal.date === shiftDate(today, 1) ? labels.tomorrow : labels.weekday(meal.date);
    const pairing =
      withWine && meal.kind !== "out" && meal.kind !== "leftovers" && wines.some((wine) => wine.quantity > 0)
        ? pairWines(wines, dishFeatures([title, recipe?.recipeCategory, recipe?.keywords, ...(recipe?.recipeIngredient ?? meal.ingredients ?? [])]), 1, now.getFullYear())[0]
        : undefined;
    return {
      date: meal.date,
      when: day ? `${day} · ${slotLabel(meal.slot)}` : slotLabel(meal.slot),
      slot: meal.slot,
      title: clean(title),
      recipeId: recipe?.id ? recipeId : null,
      ...(pairing && pairing.level !== "possible"
        ? { wine: { id: pairing.wine.id, name: clean(wineTitle(pairing.wine), 60), color: pairing.wine.color } }
        : {}),
    };
  };

  const meals = data.meals.filter((meal) => meal.date === today && !meal.completed).sort(order).map((meal) => toWidgetMeal(meal, true));
  const until = shiftDate(today, 3);
  const upcoming = data.meals
    .filter((meal) => meal.date > today && meal.date <= until)
    .sort(order)
    .slice(0, 4)
    .map((meal) => toWidgetMeal(meal, false));

  const soon = shiftDate(today, 3);
  const day = (value: string) => new Date(`${value}T12:00:00`).getTime();
  const near = data.stock
    .filter((item) => item.expires && item.expires >= today && item.expires <= soon)
    .sort((a, b) => a.expires.localeCompare(b.expires));
  const expiring = near.slice(0, 6).map((item) => {
    const days = Math.round((day(item.expires) - day(today)) / 86_400_000);
    return { name: clean(item.name, 40), days, due: days <= 0 ? labels.dueToday : days === 1 ? labels.dueTomorrow : labels.dueIn(days) };
  });

  const left = shopping.filter((item) => !item.checked);
  const open = winesToOpen(wines, now.getFullYear(), 20);
  return {
    version: 2,
    date: today,
    meals,
    upcoming,
    expiring,
    expiringCount: near.length,
    shopping: left.length,
    shoppingItems: left.slice(0, 8).map((item) => clean(item.label, 50)),
    cellar: {
      bottles: wines.reduce((sum, wine) => sum + Math.max(0, wine.quantity), 0),
      toOpen: open.reduce((sum, wine) => sum + wine.quantity, 0),
      names: open.slice(0, 3).map((wine) => clean(wineTitle(wine), 50)),
    },
    accent,
    labels: {
      title: labels.title,
      noMeal: labels.noMeal,
      planMeal: labels.planMeal,
      upcoming: labels.upcoming,
      lunch: labels.lunch,
      dinner: labels.dinner,
      toUse: labels.toUse,
      nothingToUse: labels.nothingToUse,
      shoppingTitle: labels.shoppingTitle,
      shoppingCount: labels.shoppingCount,
      shoppingDone: labels.shoppingDone,
      storesTitle: labels.storesTitle,
      cellarTitle: labels.cellarTitle,
      toOpen: labels.toOpen,
      pairWith: labels.pairWith,
      today: labels.today,
      tomorrow: labels.tomorrow,
    },
  };
}

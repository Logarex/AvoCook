import { createContext, useContext } from "react";

/** Every main screen that can sit in the tab bar. */
export const MAIN_TABS = ["recipes", "planning", "kitchen", "shoppingList", "community", "cellar"] as const;
export type MainTab = (typeof MAIN_TABS)[number];

/** Recipes, meals, stores (pantry and cellar) and shopping: community and cellar stay one tap away. */
export const DEFAULT_MAIN_TABS: MainTab[] = ["recipes", "planning", "kitchen", "shoppingList"];
/** Four tabs leave room for the round search button beside the bar without squeezing the labels. */
export const MAX_MAIN_TABS = 4;

const isMainTab = (value: unknown): value is MainTab =>
  typeof value === "string" && (MAIN_TABS as readonly string[]).includes(value);

/** Keeps Recipes first, drops unknown or repeated tabs and never shows more than four. */
export function normalizeMainTabs(value: unknown): MainTab[] {
  if (!Array.isArray(value)) return [...DEFAULT_MAIN_TABS];
  const tabs = [...new Set(value.filter(isMainTab))].filter((tab) => tab !== "recipes");
  return ["recipes" as MainTab, ...tabs].slice(0, MAX_MAIN_TABS);
}

export function parseStoredMainTabs(raw: string | null): MainTab[] {
  if (!raw) return [...DEFAULT_MAIN_TABS];
  try {
    return normalizeMainTabs(JSON.parse(raw));
  } catch {
    return [...DEFAULT_MAIN_TABS];
  }
}

/** Turns a tab on or off, keeping the canonical order so the bar never jumps around. */
export function toggleMainTab(tabs: MainTab[], tab: MainTab): MainTab[] {
  if (tab === "recipes") return tabs;
  if (tabs.includes(tab)) return tabs.filter((value) => value !== tab);
  if (tabs.length >= MAX_MAIN_TABS) return tabs;
  return MAIN_TABS.filter((value) => value === tab || tabs.includes(value));
}

/** The neighbour a swipe opens, or undefined at either end. */
export function adjacentMainTab(tabs: MainTab[], current: MainTab, step: 1 | -1): MainTab | undefined {
  const index = tabs.indexOf(current);
  if (index < 0) return undefined;
  return tabs[index + step];
}

export type MainTabsValue = { tabs: MainTab[]; setTabs: (tabs: MainTab[]) => Promise<void> };
export const MainTabsContext = createContext<MainTabsValue>({ tabs: DEFAULT_MAIN_TABS, setTabs: async () => undefined });

export const useMainTabs = () => useContext(MainTabsContext);

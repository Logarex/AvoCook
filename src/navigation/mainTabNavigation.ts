import type { MainTab } from "../features/preferences/mainTabs";
import type { RootStackParamList } from "./types";

type Transition = "slide_from_left" | "slide_from_right";
type Navigate = <K extends keyof RootStackParamList>(
  ...args: undefined extends RootStackParamList[K]
    ? [screen: K, params?: RootStackParamList[K]]
    : [screen: K, params: RootStackParamList[K]]
) => void;

/** Opens a main screen the same way from the tab bar, a swipe or a link. */
export function navigateToMainTab(navigate: Navigate, tab: MainTab, tabTransition?: Transition) {
  const transition = tabTransition ? { tabTransition } : {};
  switch (tab) {
    case "recipes":
      return navigate("Recipes", transition);
    case "planning":
      return navigate("Planning", { section: "today", ...transition });
    case "kitchen":
      return navigate("Kitchen", { section: "stock", ...transition });
    case "shoppingList":
      return navigate("ShoppingList", transition);
    case "community":
      return navigate("Community", transition);
    case "cellar":
      return navigate("Cellar", transition);
  }
}

export const MAIN_TAB_ROUTES: Record<string, MainTab> = {
  Recipes: "recipes",
  Planning: "planning",
  Kitchen: "kitchen",
  ShoppingList: "shoppingList",
  Community: "community",
  Cellar: "cellar",
};

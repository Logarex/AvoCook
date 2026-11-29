import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Platform } from "react-native";
import { useRecipes } from "../recipes/RecipesProvider";
import { useShoppingList } from "../shopping/ShoppingListProvider";
import {
  clearSpotlightIndex,
  clearTodayWidget,
  publishTodayWidget,
  replaceSpotlightIndex,
} from "./appleIntegrations";
import type { KitchenData } from "./kitchen";
import { winesToOpen } from "../cellar/cellar";

const winesToOpenCount = (data: KitchenData) =>
  winesToOpen(data.wines ?? [], new Date().getFullYear(), 1000).reduce((sum, wine) => sum + wine.quantity, 0);
import { useLocalDay } from "./useLocalDay";
import { todayWidgetSnapshot } from "./widgetSnapshot";
import { paletteColors } from "../../theme/colors";
import { useAppTheme } from "../../theme/ThemeProvider";

/** Keeps the iOS Today widget and the Spotlight recipe index in step with the app. */
export function AppleSurfaces({ account, ready, data }: { account: string; ready: boolean; data: KitchenData }) {
  if (Platform.OS !== "ios") return null;
  return <AppleSurfacesSync account={account} ready={ready} data={data} />;
}

function AppleSurfacesSync({ account, ready, data }: { account: string; ready: boolean; data: KitchenData }) {
  const { t, i18n } = useTranslation();
  const { palette } = useAppTheme();
  const { recipes, loading } = useRecipes();
  const shopping = useShoppingList();
  const today = useLocalDay();
  const signedOut = account === "signed-out";
  const items = shopping.items;

  useEffect(() => {
    if (signedOut) {
      clearTodayWidget();
      return;
    }
    if (!ready || loading) return;
    const timer = setTimeout(() => {
      const remaining = items.filter((item) => !item.checked).length;
      const weekday = (date: string) =>
        new Date(`${date}T12:00:00`).toLocaleDateString(i18n.language, { weekday: "long" }).replace(/^\p{L}/u, (letter) => letter.toUpperCase());
      publishTodayWidget(
        todayWidgetSnapshot(
          data,
          recipes,
          items,
          { light: paletteColors[palette].light.primary, dark: paletteColors[palette].dark.primary },
          {
            title: t("widgets.title"),
            noMeal: t("widgets.noMeal"),
            planMeal: t("widgets.planMeal"),
            upcoming: t("widgets.upcoming"),
            lunch: t("kitchen.lunch"),
            dinner: t("kitchen.dinner"),
            toUse: t("widgets.toUse"),
            nothingToUse: t("widgets.nothingToUse"),
            shoppingTitle: t("shoppingList.title"),
            shoppingCount: t("widgets.shopping", { count: remaining }),
            shoppingDone: t("widgets.shoppingDone"),
            storesTitle: t("tabs.stores"),
            cellarTitle: t("cellar.title"),
            toOpen: t("widgets.toOpen", { count: winesToOpenCount(data) }),
            pairWith: t("cellar.pairWith"),
            today: t("widgets.title"),
            tomorrow: t("widgets.tomorrow"),
            simple: t("kitchen.simple"),
            leftovers: t("kitchen.leftovers"),
            out: t("kitchen.out"),
            dueToday: t("widgets.dueToday"),
            dueTomorrow: t("widgets.tomorrow"),
            dueIn: (count) => t("widgets.dueIn", { count }),
            weekday,
          },
        ),
      );
    }, 1000);
    return () => clearTimeout(timer);
  }, [signedOut, ready, loading, data, recipes, items, palette, t, i18n.language, today]);

  useEffect(() => {
    if (signedOut) {
      void clearSpotlightIndex().catch(() => undefined);
      return;
    }
    if (loading) return;
    const timer = setTimeout(() => {
      void replaceSpotlightIndex(recipes).catch((error: unknown) =>
        console.warn("[Spotlight] Could not index recipes", error),
      );
    }, 3000);
    return () => clearTimeout(timer);
  }, [signedOut, loading, recipes]);
  return null;
}

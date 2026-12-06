import { useTranslation } from "react-i18next";
import { Platform, StyleSheet, Switch, View } from "react-native";
import { MAIN_TABS, MAX_MAIN_TABS, toggleMainTab, useMainTabs, type MainTab } from "../features/preferences/mainTabs";
import { useAppTheme } from "../theme/ThemeProvider";
import { AppText } from "./AppText";

const labels: Record<MainTab, [string, string]> = {
  recipes: ["recipes.title", "tabs.recipesHelp"],
  planning: ["tabs.meals", "tabs.mealsHelp"],
  kitchen: ["tabs.stores", "tabs.storesHelp"],
  shoppingList: ["shoppingList.title", "tabs.shoppingHelp"],
  community: ["community.title", "tabs.communityHelp"],
  cellar: ["cellar.title", "tabs.cellarHelp"],
};

/** Which screens sit in the tab bar. Hidden ones stay reachable from Recipes and Stores. */
export function MainTabsPicker() {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const { tabs, setTabs } = useMainTabs();
  const full = tabs.length >= MAX_MAIN_TABS;
  return (
    <View style={styles.wrap}>
      <View style={styles.heading}>
        <AppText variant="label">{t("tabs.title")}</AppText>
        <AppText muted variant="caption">{t("tabs.count", { count: tabs.length, max: MAX_MAIN_TABS })}</AppText>
      </View>
      {MAIN_TABS.map((tab) => {
        const on = tabs.includes(tab);
        const locked = tab === "recipes" || (!on && full);
        return (
          <View key={tab} style={styles.row}>
            <View style={styles.copy}>
              <AppText>{t(labels[tab][0])}</AppText>
              <AppText muted variant="caption">{t(labels[tab][1])}</AppText>
            </View>
            <Switch
              accessibilityLabel={t(labels[tab][0])}
              accessibilityRole="switch"
              accessibilityState={{ checked: on, disabled: locked }}
              disabled={locked}
              value={on}
              onValueChange={() => void setTabs(toggleMainTab(tabs, tab))}
              thumbColor={Platform.OS === "android" ? (on ? colors.primary : colors.textMuted) : undefined}
              trackColor={{ false: colors.border, true: Platform.OS === "android" ? colors.chip : colors.primary }}
            />
          </View>
        );
      })}
      <AppText muted variant="caption">{t("tabs.hiddenHelp")}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  heading: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48 },
  copy: { flex: 1, minWidth: 0, gap: 2 },
});

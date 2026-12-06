import { ChevronRight } from "lucide-react-native";
import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import { AppText } from "../../components/AppText";
import { wineTitle } from "../../features/cellar/cellar";
import { dishFeatures, pairWines } from "../../features/cellar/pairing";
import type { Wine } from "../../features/cellar/types";
import type { Recipe } from "../../features/recipes/types";
import { radius, spacing, wineSwatches } from "../../theme/colors";
import { useAppTheme } from "../../theme/ThemeProvider";

/** "With: Chablis 2021 · Ideal" under a planned meal, when the cellar has a good match. */
export type PairingTarget = { recipeId?: string; mealTitle?: string };

export function MealWinePairing({ wines, title, recipe, ingredients, onOpen }: { wines: Wine[]; title: string; recipe?: Recipe; ingredients?: string[]; onOpen: (target: PairingTarget) => void }) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const best = useMemo(() => {
    if (!wines.some((wine) => wine.quantity > 0)) return undefined;
    const features = dishFeatures([title, recipe?.recipeCategory, recipe?.keywords, ...(recipe?.recipeIngredient ?? ingredients ?? [])]);
    return pairWines(wines, features, 1)[0];
  }, [wines, title, recipe, ingredients]);
  if (!best || best.level === "possible") return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t("cellar.pairWith")} ${wineTitle(best.wine)}, ${t(`cellar.level_${best.level}`)}`}
      onPress={() => onOpen(recipe?.id ? { recipeId: recipe.id } : { mealTitle: title })}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.chip : `${wineSwatches.red}14` }]}
    >
      <View style={[styles.swatch, { backgroundColor: wineSwatches[best.wine.color] }]} />
      <View style={styles.copy}>
        <AppText variant="label" numberOfLines={1}>{`${t("cellar.pairWith")} ${wineTitle(best.wine)}`}</AppText>
        <AppText muted variant="caption" numberOfLines={1}>
          {[t(`cellar.level_${best.level}`), best.reasons[0] ? t(`cellar.why_${best.reasons[0]}`) : undefined].filter(Boolean).join(" · ")}
        </AppText>
      </View>
      <ChevronRight size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.sm, borderRadius: radius.md, minHeight: 48 },
  swatch: { width: 8, height: 30, borderRadius: 4 },
  copy: { flex: 1, minWidth: 0, gap: 2 },
});

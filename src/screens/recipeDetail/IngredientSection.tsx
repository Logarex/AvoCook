import { markdownToPlainText } from "../../features/markdown/markdown";
import { Check, ShoppingCart, Copy } from "lucide-react-native";
import React, { useMemo } from "react";
import { groupIngredientIndexes, type RecipeLayout } from "../../features/recipes/recipeLayout";
import * as Clipboard from "expo-clipboard";
import { Pressable, View } from "react-native";
import { useTranslation } from "react-i18next";
import { MarkdownText } from "../../components/MarkdownText";
import { AppText } from "../../components/AppText";
import { GlassPanel } from "../../components/GlassPanel";
import { IconButton } from "../../components/IconButton";
import { useAppTheme } from "../../theme/ThemeProvider";
import { styles } from "./recipeDetailStyles";

export function IngredientSection({
  title,
  items,
  details,
  checkedIndexes,
  checkedCount,
  onAddAll,
  onAddItem,
  onResetChecked,
  onToggleItem,
}: {
  title: string;
  items: string[];
  details?: RecipeLayout["ingredients"];
  checkedIndexes: Set<number>;
  checkedCount: number;
  onAddAll: () => void;
  onAddItem: (ingredient: string) => void;
  onResetChecked: () => void;
  onToggleItem: (index: number) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const groups = useMemo(() => groupIngredientIndexes(items, details), [items, details]);
  if (!items.length) {
    return null;
  }

  return (
    <GlassPanel style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleBlock}>
          <AppText variant="subtitle">{title}</AppText>
          {checkedCount > 0 ? (
            <AppText muted variant="caption">
              {t("recipes.ingredientsChecked", {
                checked: checkedCount,
                total: items.length,
              })}
            </AppText>
          ) : null}
        </View>
        <View style={styles.ingredientHeaderActions}>
          <IconButton
            icon={Copy}
            label={t(
              checkedCount > 0
                ? "recipes.copyRemainingIngredients"
                : "recipes.copyIngredients",
            )}
            onPress={() => {
              const toCopy =
                checkedCount > 0
                  ? items.filter((_, index) => !checkedIndexes.has(index))
                  : items;
              void Clipboard.setStringAsync(toCopy.map(markdownToPlainText).join("\n"));
            }}
            tone="primary"
          />
          <IconButton
            icon={ShoppingCart}
            label={t(
              checkedCount > 0
                ? "shoppingList.addSelectedFromRecipe"
                : "shoppingList.addFromRecipe",
            )}
            onPress={onAddAll}
            tone="primary"
          />
        </View>
      </View>
      <View style={styles.sectionItems}>
        {groups.map(({ label, indexes }) => (
          <View key={label} style={styles.sectionItems}>
            {(label || groups.length > 1) ? (
              <AppText variant="label">{label || t("editor.ingredientUngrouped")}</AppText>
            ) : null}
            {indexes.map((index) => {
              const item = items[index];
              const checked = checkedIndexes.has(index);
              return (
                <View key={`${item}-${index}`} style={styles.ingredientRow}>
                  <Pressable
                    accessibilityLabel={t(
                      checked
                        ? "recipes.unmarkIngredientReady"
                        : "recipes.markIngredientReady",
                      { ingredient: item },
                    )}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked }}
                    onPress={() => onToggleItem(index)}
                    style={({ pressed }) => [
                      styles.ingredientCheckTarget,
                      { opacity: pressed ? 0.72 : 1 },
                    ]}
                  >
                    <View
                      style={[
                        styles.checkCircle,
                        {
                          backgroundColor: checked ? colors.success : "transparent",
                          borderColor: checked ? colors.success : colors.border,
                        },
                      ]}
                    >
                      {checked ? (
                        <Check
                          color={colors.textInverted}
                          size={15}
                          strokeWidth={3}
                        />
                      ) : null}
                    </View>
                    <MarkdownText
                      containerStyle={styles.rowText}
                      style={[
                        checked
                          ? [styles.checkedItemText, { color: colors.textMuted }]
                          : undefined,
                      ]}
                    >
                      {item}
                    </MarkdownText>
                  </Pressable>
                  <IconButton
                    icon={ShoppingCart}
                    label={t("shoppingList.addIngredientFromRecipe", {
                      ingredient: item,
                    })}
                    onPress={() => onAddItem(item)}
                    tone="primary"
                    style={styles.ingredientAction}
                  />
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </GlassPanel>
  );
}

import { Clock, Tag } from "lucide-react-native";
import React from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { markdownToPlainText } from "../features/markdown/markdown";
import type { CookbookClient } from "../features/nextcloud/cookbookClient";
import { getRecipeCategoryLabel } from "../features/recipes/categories";
import { getPreferredDisplayRecipeImage } from "../features/recipes/recipeImageReferences";
import { Recipe } from "../features/recipes/types";
import { radius, spacing } from "../theme/colors";
import { useAppTheme } from "../theme/ThemeProvider";
import { humanDuration } from "../utils/duration";
import { AppText } from "./AppText";
import { getRecipeCardHeight, getRecipeTileHeight, RECIPE_TILE_ART_HEIGHT } from "./recipeCardLayout";
import { RecipeIllustration } from "./RecipeIllustration";
import { RecipeImage } from "./RecipeImage";

export const RecipeCard = React.memo(function RecipeCard({
  fallbackImageUri,
  imageClient,
  recipe,
  onLongPress,
  onPress,
  tile = false,
}: {
  /** Grid look of the mockups: the dish on top, the name and time below. */
  tile?: boolean;
  fallbackImageUri?: string;
  imageClient?: CookbookClient | null;
  recipe: Recipe;
  onLongPress?: () => void;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  const { fontScale } = useWindowDimensions();
  const { t } = useTranslation();
  const categoryLabel = getRecipeCategoryLabel(recipe.recipeCategory, t);
  const imageUri = getPreferredDisplayRecipeImage(recipe) || fallbackImageUri;
  const imageSource = imageUri
    ? {
        uri: imageUri,
        headers: imageClient?.getImageHeaders(imageUri),
      }
    : null;
  const totalTime = humanDuration(recipe.totalTime || recipe.prepTime);
  const accessibilityParts = [
    recipe.name,
    recipe.description,
    totalTime,
    categoryLabel,
  ].filter((value): value is string => Boolean(value));

  const image = (
    <RecipeImage
      key={`${imageUri}-${fallbackImageUri}`}
      fallbackSource={fallbackImageUri ? { uri: fallbackImageUri, headers: imageClient?.getImageHeaders(fallbackImageUri) } : null}
      accessible={false}
      source={imageSource}
      style={styles.image}
      contentFit="cover"
    >
      <RecipeIllustration recipe={recipe} plate={0.62} />
    </RecipeImage>
  );

  if (tile) {
    const servings = recipe.recipeYield > 0 ? t("home.servings", { count: recipe.recipeYield }) : "";
    const line = [totalTime, servings].filter(Boolean).join(" · ");
    return (
      <Pressable
        accessibilityLabel={[...accessibilityParts.map(markdownToPlainText), servings].filter(Boolean).join(", ")}
        accessibilityRole="button"
        onLongPress={onLongPress}
        onPress={onPress}
        style={({ pressed }) => [
          styles.tile,
          { height: getRecipeTileHeight(fontScale), backgroundColor: colors.backgroundElevated, shadowColor: colors.shadow, opacity: pressed ? 0.85 : 1 },
        ]}
      >
        <View style={styles.tileArt}>{image}</View>
        <View style={styles.tileBody}>
          <AppText markdown variant="label" style={styles.tileTitle} numberOfLines={2} adjustsFontSizeToFit={false}>
            {recipe.name}
          </AppText>
          {line ? <AppText muted variant="caption" numberOfLines={1}>{line}</AppText> : null}
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityLabel={accessibilityParts
        .map(markdownToPlainText)
        .join(", ")}
      accessibilityRole="button"
      onLongPress={onLongPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          height: getRecipeCardHeight(fontScale),
          backgroundColor: colors.backgroundElevated,
          borderColor: colors.border,
          opacity: pressed ? 0.82 : 1,
        },
      ]}
    >
      <View style={[styles.imageWrap, { backgroundColor: colors.chip }]}>
        <RecipeImage
          key={`${imageUri}-${fallbackImageUri}`}
          fallbackSource={
            fallbackImageUri
              ? {
                  uri: fallbackImageUri,
                  headers: imageClient?.getImageHeaders(fallbackImageUri),
                }
              : null
          }
          accessible={false}
          source={imageSource}
          style={styles.image}
          contentFit="cover"
        >
          <RecipeIllustration recipe={recipe} plate={tile ? 0.62 : 0.8} />
        </RecipeImage>
      </View>
      <View style={styles.body}>
        <AppText
          markdown
          variant="label"
          style={styles.title}
          numberOfLines={2}
          adjustsFontSizeToFit={false}
        >
          {recipe.name}
        </AppText>
        {recipe.description ? (
          <AppText markdown muted variant="caption" numberOfLines={1}>
            {recipe.description}
          </AppText>
        ) : null}
        <View style={styles.meta}>
          {totalTime ? (
            <View style={[styles.metaItem, { flexShrink: 0 }]}>
              <Clock color={colors.textMuted} size={14} />
              <AppText muted variant="caption">
                {totalTime}
              </AppText>
            </View>
          ) : null}
          {recipe.recipeCategory ? (
            <View style={styles.metaItem}>
              <Tag color={colors.textMuted} size={14} />
              <AppText
                markdown
                muted
                variant="caption"
                numberOfLines={1}
                adjustsFontSizeToFit={false}
                style={{ flexShrink: 1 }}
              >
                {categoryLabel}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  tile: {
    borderRadius: radius.md,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
  },
  tileArt: { height: RECIPE_TILE_ART_HEIGHT, overflow: "hidden", borderTopLeftRadius: radius.md, borderTopRightRadius: radius.md },
  tileBody: { flex: 1, gap: 2, paddingHorizontal: spacing.sm, paddingTop: spacing.sm, paddingBottom: spacing.xs },
  tileTitle: { fontSize: 16, lineHeight: 20, fontWeight: "700" },
  title: { fontSize: 17, lineHeight: 22 },
  card: {
    borderRadius: radius.md,
    borderWidth: 0,
    flexDirection: "row",
    gap: spacing.sm,
    overflow: "hidden",
    padding: spacing.sm,
  },
  imageWrap: {
    alignSelf: "center",
    alignItems: "center",
    aspectRatio: 1,
    borderRadius: radius.sm,
    justifyContent: "center",
    overflow: "hidden",
    width: 88,
  },
  image: {
    height: "100%",
    width: "100%",
  },
  body: {
    flex: 1,
    gap: spacing.xs,
    justifyContent: "center",
    minWidth: 0,
  },
  meta: {
    flexDirection: "row",
    gap: spacing.sm,
    overflow: "hidden",
  },
  metaItem: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xxs,
    maxWidth: "100%",
    flexShrink: 1,
  },
});

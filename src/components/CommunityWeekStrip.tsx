import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Image } from "expo-image";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useBlockedAuthors, withoutBlockedAuthors } from "../features/community/communityBlocks";
import {
  cacheCommunityFeed,
  COMMUNITY_CACHE_TTL_MS,
  getCachedCommunityFeed,
  hydrateCommunityCache,
} from "../features/community/communityCache";
import { fetchCommunityRecipes, isRemoteUrl, type CommunityRecipe } from "../features/community/communityClient";
import { markdownToPlainText } from "../features/markdown/markdown";
import type { RootStackParamList } from "../navigation/types";
import { radius, spacing } from "../theme/colors";
import { useAppTheme } from "../theme/ThemeProvider";
import { humanDuration } from "../utils/duration";
import { AppText } from "./AppText";
import { GlassSurface } from "./GlassSurface";
import { RecipeIllustration } from "./RecipeIllustration";

const SCOPE = "home-week";
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Newest community recipes, the week's first, for the strip at the top of Recipes. */
export function pickWeekRecipes(recipes: CommunityRecipe[], now = Date.now(), limit = 8): CommunityRecipe[] {
  const recent = recipes.filter((recipe) => now - Date.parse(recipe.createdAt) <= WEEK_MS);
  return (recent.length >= 3 ? recent : recipes).slice(0, limit);
}

/** "From the community this week": a light strip of the newest shared recipes. Hidden when offline or empty. */
export function CommunityWeekStrip() {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const blocked = useBlockedAuthors();
  const [recipes, setRecipes] = useState<CommunityRecipe[]>(() => getCachedCommunityFeed(SCOPE)?.recipes ?? []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        await hydrateCommunityCache();
        const cached = getCachedCommunityFeed(SCOPE);
        if (cached && active) setRecipes(cached.recipes);
        if (cached && Date.now() - cached.fetchedAt < COMMUNITY_CACHE_TTL_MS) return;
        const result = await fetchCommunityRecipes({ sortBy: "recent", pageSize: 12 });
        cacheCommunityFeed(SCOPE, { ...result, fetchedAt: Date.now() });
        if (active) setRecipes(result.recipes);
      } catch (error) {
        // Offline or community unavailable: the strip simply stays hidden.
        console.warn("community", "Could not load this week's recipes", error);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const shown = pickWeekRecipes(withoutBlockedAuthors(recipes, blocked));
  if (!shown.length) return null;

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <AppText variant="subtitle" style={styles.title} numberOfLines={1}>{t("home.communityWeek")}</AppText>
        <Pressable accessibilityRole="link" hitSlop={10} onPress={() => navigation.navigate("Community")}>
          <AppText variant="label" style={{ color: colors.primaryStrong }}>{t("home.seeAll")}</AppText>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {shown.map((recipe) => {
          const title = markdownToPlainText(recipe.title);
          const time = humanDuration(recipe.cookTime) ?? humanDuration(recipe.prepTime);
          const line = [t("home.byAuthor", { author: recipe.authorName }), time].filter(Boolean).join(" · ");
          return (
            <Pressable
              key={recipe.id}
              accessibilityRole="button"
              accessibilityLabel={`${title}, ${line}`}
              onPress={() => navigation.navigate("CommunityDetail", { id: recipe.id })}
              style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
            >
              <GlassSurface style={[styles.card, { borderColor: colors.border }]}>
                <View style={styles.thumb}>
                  {isRemoteUrl(recipe.imageUrl) ? (
                    <Image source={{ uri: recipe.imageUrl }} style={styles.photo} contentFit="cover" accessible={false} />
                  ) : (
                    <RecipeIllustration recipe={{ name: recipe.title }} plate={0.8} />
                  )}
                </View>
                <View style={styles.copy}>
                  <AppText variant="label" numberOfLines={1}>{title}</AppText>
                  <AppText muted variant="caption" numberOfLines={1}>{line}</AppText>
                </View>
              </GlassSurface>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs, marginBottom: spacing.sm },
  header: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: spacing.sm, paddingHorizontal: spacing.md },
  title: { flexShrink: 1, fontSize: 18 },
  row: { gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: 2 },
  card: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.xs, paddingRight: spacing.md, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, width: 236 },
  thumb: { width: 56, height: 56, borderRadius: radius.sm, overflow: "hidden" },
  photo: { width: "100%", height: "100%" },
  copy: { flex: 1, minWidth: 0, gap: 2 },
});

import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Eye, KeyRound, Send } from "lucide-react-native";
import React, { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Switch, View } from "react-native";
import { AppText } from "../../components/AppText";
import { DisclosureSection } from "../../components/DisclosureSection";
import { GlassPanel } from "../../components/GlassPanel";
import { PrimaryButton } from "../../components/PrimaryButton";
import { Screen } from "../../components/Screen";
import { ScreenHeader } from "../../components/ScreenHeader";
import { TextField } from "../../components/TextField";
import { wineTitle, winesToOpen } from "../../features/cellar/cellar";
import { dishFeatures, pairWines } from "../../features/cellar/pairing";
import { askSommelier, buildSommelierPrompt, type SommelierAnswer, type SommelierDish } from "../../features/cellar/sommelier";
import type { Wine } from "../../features/cellar/types";
import { useCellar, useSommelierContext } from "../../features/cellar/useCellar";
import { fridgeErrorKey } from "../../features/kitchen/fridgeAssistant";
import { providerMessage } from "../../features/import/photoRecipeImport";
import { useKitchen } from "../../features/kitchen/KitchenProvider";
import { localDate, shiftDate } from "../../features/kitchen/kitchen";
import { usePreferences } from "../../features/preferences/PreferencesProvider";
import { useRecipes } from "../../features/recipes/RecipesProvider";
import type { RootStackParamList } from "../../navigation/types";
import { radius, spacing, wineSwatches } from "../../theme/colors";
import { useAppTheme } from "../../theme/ThemeProvider";
import { StageBadge } from "./cellarUi";

type Props = NativeStackScreenProps<RootStackParamList, "Sommelier">;
type Exchange = { question: string; answer?: SommelierAnswer; error?: string };

export function SommelierScreen({ navigation, route }: Props) {
  const { t, i18n } = useTranslation();
  const { colors } = useAppTheme();
  const cellar = useCellar();
  const kitchen = useKitchen();
  const { recipes } = useRecipes();
  const { llmSettings } = usePreferences();
  const [options, setOptions] = useSommelierContext();
  const [question, setQuestion] = useState(route.params?.question ?? "");
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);

  const dish = useMemo<SommelierDish | undefined>(() => {
    // Without a dish chosen, the next meal planned today (dinner after 2 pm).
    let recipeId = route.params?.recipeId;
    let mealTitle = route.params?.mealTitle;
    if (!recipeId && !mealTitle) {
      const today = localDate();
      const afternoon = new Date().getHours() >= 14;
      const meals = kitchen.data.meals.filter((meal) => meal.date === today && !meal.completed && meal.kind !== "out");
      const meal = (afternoon ? meals.find((row) => row.slot === "dinner") : undefined) ?? meals.find((row) => row.slot === (afternoon ? "dinner" : "lunch")) ?? meals[0];
      if (meal) {
        recipeId = meal.linkedRecipeId ?? meal.recipeId ?? undefined;
        mealTitle = meal.title;
      }
    }
    const recipe = recipeId ? recipes.find((row) => row.id === recipeId) : undefined;
    const title = recipe?.name ?? mealTitle;
    if (!title) return undefined;
    const ingredients = recipe?.recipeIngredient ?? [];
    return { title, ingredients, features: dishFeatures([title, recipe?.recipeCategory, recipe?.keywords, ...ingredients]) };
  }, [route.params?.recipeId, route.params?.mealTitle, recipes, kitchen.data.meals]);

  const toOpen = useMemo(() => winesToOpen(cellar.wines, undefined, 4), [cellar.wines]);
  const pairings = useMemo(() => (dish?.features ? pairWines(cellar.wines, dish.features) : []), [dish, cellar.wines]);

  const upcomingMeals = useMemo(() => {
    const today = localDate();
    const until = shiftDate(today, 7);
    return kitchen.data.meals
      .filter((meal) => meal.date >= today && meal.date <= until)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((meal) => {
        const recipe = recipes.find((row) => row.id === (meal.linkedRecipeId ?? meal.recipeId));
        return `${meal.date} ${meal.slot}: ${meal.title ?? recipe?.name ?? ""}`.trim();
      })
      .filter((line) => !line.endsWith(":"));
  }, [kitchen.data.meals, recipes]);

  const hasKey = Boolean(llmSettings.apiKey.trim());
  const input = (text: string) => ({ question: text, wines: cellar.wines, dish, upcomingMeals, options, locale: i18n.language });

  const send = () => {
    const text = question.trim();
    if (!text || busy) return;
    setQuestion("");
    setBusy(true);
    const controller = new AbortController();
    abort.current = controller;
    setExchanges((current) => [...current, { question: text }]);
    void askSommelier(input(text), llmSettings, controller.signal)
      .then((answer) => setExchanges((current) => current.map((row, index) => (index === current.length - 1 ? { ...row, answer } : row))))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const detail = providerMessage(error);
        const text = detail ? `${t(fridgeErrorKey(error))} ${t("aiGuide.testDetail", { detail })}` : t(fridgeErrorKey(error));
        setExchanges((current) => current.map((row, index) => (index === current.length - 1 ? { ...row, error: text } : row)));
      })
      .finally(() => setBusy(false));
  };

  const showPrompt = () => {
    const { prompt } = buildSommelierPrompt(input(question.trim() || t("cellar.sampleQuestion")));
    Alert.alert(t("cellar.contextPreview"), prompt.length > 3000 ? `${prompt.slice(0, 3000)}…` : prompt);
  };

  const wineChip = (wine: Wine) => (
    <Pressable key={wine.id} accessibilityRole="button" onPress={() => navigation.navigate("WineDetail", { id: wine.id })}
      style={[styles.wineChip, { backgroundColor: colors.chip }]}>
      <View style={[styles.dot, { backgroundColor: wineSwatches[wine.color] }]} />
      <AppText variant="label" style={{ color: colors.primaryStrong }} numberOfLines={1}>{wineTitle(wine)}</AppText>
    </Pressable>
  );

  const toggle = (key: keyof typeof options, label: string, help: string) => (
    <View style={styles.toggle}>
      <View style={styles.grow}>
        <AppText variant="label">{label}</AppText>
        <AppText muted variant="caption">{help}</AppText>
      </View>
      <Switch
        accessibilityLabel={label}
        value={options[key]}
        onValueChange={(value) => setOptions({ ...options, [key]: value })}
        thumbColor={Platform.OS === "android" ? (options[key] ? colors.primary : colors.textMuted) : undefined}
        trackColor={{ false: colors.border, true: Platform.OS === "android" ? colors.chip : colors.primary }}
      />
    </View>
  );

  return (
    <Screen contentStyle={styles.content} header={<ScreenHeader title={t("cellar.sommelier")} onBack={() => navigation.goBack()} />}>
      {dish ? (
        <GlassPanel style={styles.panel}>
          <AppText muted variant="caption">{t("cellar.forDish")}</AppText>
          <AppText variant="subtitle">{dish.title}</AppText>
          {pairings.length ? (
            pairings.map((pairing) => (
              <Pressable key={pairing.wine.id} accessibilityRole="button" onPress={() => navigation.navigate("WineDetail", { id: pairing.wine.id })}
                style={({ pressed }) => [styles.pairing, { borderColor: colors.border, backgroundColor: pressed ? colors.chip : "transparent" }]}>
                <View style={[styles.swatch, { backgroundColor: wineSwatches[pairing.wine.color] }]} />
                <View style={styles.grow}>
                  <View style={styles.rowBetween}>
                    <AppText variant="label" style={styles.grow} numberOfLines={2}>{wineTitle(pairing.wine)}</AppText>
                    <AppText variant="caption" style={{ color: colors.primaryStrong, fontWeight: "700" }}>{t(`cellar.level_${pairing.level}`)}</AppText>
                  </View>
                  {pairing.reasons.length ? (
                    <AppText muted variant="caption">{pairing.reasons.slice(0, 2).map((reason) => t(`cellar.why_${reason}`)).join(" ")}</AppText>
                  ) : null}
                  <StageBadge stage={pairing.stage} />
                </View>
              </Pressable>
            ))
          ) : (
            <AppText muted>{cellar.wines.some((wine) => wine.quantity > 0) ? t("cellar.noPairing") : t("cellar.emptyForPairing")}</AppText>
          )}
          <AppText muted variant="caption">{t("cellar.pairingOffline")}</AppText>
        </GlassPanel>
      ) : null}

      {!dish && toOpen.length ? (
        <GlassPanel style={styles.panel}>
          <AppText variant="subtitle">{t("cellar.toOpen")}</AppText>
          <View style={styles.chips}>{toOpen.map(wineChip)}</View>
        </GlassPanel>
      ) : null}

      {!hasKey ? (
        <GlassPanel style={styles.panel}>
          <AppText variant="label">{t("aiGuide.cardTitle")}</AppText>
          <AppText muted>{t("aiGuide.cardBody")}</AppText>
          <PrimaryButton label={t("aiGuide.open")} icon={KeyRound} onPress={() => navigation.navigate("Settings", { section: "assistant" })} />
        </GlassPanel>
      ) : (
        <>
          {exchanges.map((exchange, index) => (
            <View key={index} style={styles.exchange}>
              <View style={[styles.bubbleMine, { backgroundColor: colors.primary }]}>
                <AppText style={{ color: colors.textInverted }}>{exchange.question}</AppText>
              </View>
              {exchange.answer ? (
                <GlassPanel style={styles.bubble}>
                  <AppText>{exchange.answer.answer}</AppText>
                  {exchange.answer.wines.length ? <View style={styles.chips}>{exchange.answer.wines.map(wineChip)}</View> : null}
                </GlassPanel>
              ) : exchange.error ? (
                <AppText style={{ color: colors.danger }}>{exchange.error}</AppText>
              ) : (
                <ActivityIndicator color={colors.primary} style={styles.start} />
              )}
            </View>
          ))}
          <TextField
            label={t("cellar.askLabel")}
            value={question}
            onChangeText={setQuestion}
            placeholder={dish ? t("cellar.askPlaceholderDish") : t("cellar.askPlaceholder")}
            multiline
          />
          <View style={styles.buttons}>
            <PrimaryButton label={t("cellar.ask")} icon={Send} disabled={busy || !question.trim()} onPress={send} style={styles.grow} />
            {busy ? <PrimaryButton label={t("common.cancel")} variant="ghost" onPress={() => abort.current?.abort()} /> : null}
          </View>
          <AppText muted variant="caption">{t("cellar.aiNote")}</AppText>
        </>
      )}

      <DisclosureSection title={t("cellar.contextTitle")}>
        <GlassPanel style={styles.panel}>
          <AppText muted variant="caption">{t("cellar.contextAlways")}</AppText>
          {toggle("meals", t("cellar.contextMeals"), t("cellar.contextMealsHelp"))}
          {toggle("notes", t("cellar.contextNotes"), t("cellar.contextNotesHelp"))}
          {toggle("prices", t("cellar.contextPrices"), t("cellar.contextPricesHelp"))}
          <PrimaryButton compact variant="ghost" icon={Eye} label={t("cellar.contextPreview")} onPress={showPrompt} />
        </GlassPanel>
      </DisclosureSection>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingBottom: spacing.xxl },
  panel: { gap: spacing.sm, padding: spacing.md },
  pairing: { flexDirection: "row", gap: spacing.sm, padding: spacing.sm, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, alignItems: "center" },
  swatch: { width: 10, height: 40, borderRadius: 5 },
  grow: { flex: 1, minWidth: 0, gap: 2 },
  rowBetween: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  exchange: { gap: spacing.sm },
  bubbleMine: { alignSelf: "flex-end", maxWidth: "85%", paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 18, borderBottomRightRadius: 4 },
  bubble: { alignSelf: "flex-start", maxWidth: "92%", gap: spacing.sm, padding: spacing.md },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  wineChip: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 36, paddingHorizontal: 12, borderRadius: 18, maxWidth: "100%" },
  dot: { width: 10, height: 10, borderRadius: 5 },
  start: { alignSelf: "flex-start" },
  buttons: { flexDirection: "row", gap: spacing.sm, alignItems: "center" },
  toggle: { flexDirection: "row", alignItems: "center", gap: spacing.md },
});

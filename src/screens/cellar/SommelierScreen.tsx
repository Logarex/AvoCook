import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ArrowUp, KeyRound, Square, Wine as WineIcon } from "lucide-react-native";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppSheet } from "../../components/AppSheet";
import { AppText } from "../../components/AppText";
import { GlassPanel } from "../../components/GlassPanel";
import { GlassSurface } from "../../components/GlassSurface";
import { PrimaryButton } from "../../components/PrimaryButton";
import { Screen } from "../../components/Screen";
import { ScreenHeader } from "../../components/ScreenHeader";
import { wineTitle, winesToOpen } from "../../features/cellar/cellar";
import { dishFeatures, pairWines } from "../../features/cellar/pairing";
import { askSommelier, MAX_HISTORY, type SommelierAnswer, type SommelierDish } from "../../features/cellar/sommelier";
import type { Wine } from "../../features/cellar/types";
import { useCellar, useSommelierContext } from "../../features/cellar/useCellar";
import { fridgeErrorKey } from "../../features/kitchen/fridgeAssistant";
import { useKitchen } from "../../features/kitchen/KitchenProvider";
import { localDate, shiftDate } from "../../features/kitchen/kitchen";
import { providerMessage } from "../../features/import/photoRecipeImport";
import { usePreferences } from "../../features/preferences/PreferencesProvider";
import { useRecipes } from "../../features/recipes/RecipesProvider";
import type { RootStackParamList } from "../../navigation/types";
import { radius, spacing, wineSwatches } from "../../theme/colors";
import { useAppTheme } from "../../theme/ThemeProvider";
import { WineBottle } from "./cellarUi";

type Props = NativeStackScreenProps<RootStackParamList, "Sommelier">;
type Message = { id: number; question: string; answer?: SommelierAnswer; error?: string };

const LEVEL_TONES = {
  ideal: { light: ["#DCEFE3", "#1E6B3F"], dark: ["#1F3327", "#A6D8B6"] },
  good: { light: ["#FBEBD8", "#83440E"], dark: ["#3A2A16", "#F4C08A"] },
  possible: { light: ["#ECECEF", "#4A4A4F"], dark: ["#2C2C2E", "#C7C7CC"] },
} as const;

/** A conversation with the sommelier, like a message thread. What it may read is set in Settings › AI assistant. */
export function SommelierScreen({ navigation, route }: Props) {
  const { t, i18n } = useTranslation();
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const cellar = useCellar();
  const kitchen = useKitchen();
  const { recipes } = useRecipes();
  const { llmSettings } = usePreferences();
  const [options] = useSommelierContext();
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const scroll = useRef<ScrollView>(null);
  const nextId = useRef(1);
  const asked = useRef(false);
  /** The dish chosen in the picker: a recipe, a meal title, or none at all. */
  const [picked, setPicked] = useState<{ recipeId?: string; mealTitle?: string; none?: boolean } | null>(null);
  const [picking, setPicking] = useState(false);
  const [pickQuery, setPickQuery] = useState("");

  const dish = useMemo<SommelierDish | undefined>(() => {
    // Without a dish chosen, the next meal planned today (dinner after 2 pm).
    if (picked?.none) return undefined;
    let recipeId = picked ? picked.recipeId : route.params?.recipeId;
    let mealTitle = picked ? picked.mealTitle : route.params?.mealTitle;
    if (!picked && !recipeId && !mealTitle && !route.params?.wineId) {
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
  }, [picked, route.params?.recipeId, route.params?.mealTitle, route.params?.wineId, recipes, kitchen.data.meals]);

  const upcoming = useMemo(() => {
    const today = localDate();
    const until = shiftDate(today, 7);
    return kitchen.data.meals
      .filter((meal) => meal.date >= today && meal.date <= until && meal.kind !== "out")
      .sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot))
      .map((meal) => {
        const recipeId = meal.linkedRecipeId ?? meal.recipeId ?? undefined;
        const title = meal.title ?? recipes.find((row) => row.id === recipeId)?.name;
        return title ? { key: meal.id, title, recipeId, date: meal.date, slot: meal.slot } : null;
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row));
  }, [kitchen.data.meals, recipes]);
  const pickable = useMemo(() => {
    const query = pickQuery.trim().toLocaleLowerCase();
    return recipes
      .filter((recipe) => recipe.id && (!query || recipe.name.toLocaleLowerCase().includes(query)))
      .slice(0, 60);
  }, [recipes, pickQuery]);
  const choose = (value: { recipeId?: string; mealTitle?: string; none?: boolean }) => {
    setPicked(value);
    setPicking(false);
    setPickQuery("");
  };

  const focusWine = route.params?.wineId ? cellar.wines.find((wine) => wine.id === route.params?.wineId) : undefined;
  const pairings = useMemo(() => (dish?.features ? pairWines(cellar.wines, dish.features).slice(0, 3) : []), [dish, cellar.wines]);
  const toOpen = useMemo(() => winesToOpen(cellar.wines, undefined, 3), [cellar.wines]);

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
  const suggestions = focusWine
    ? [t("sommelierChat.aboutServe"), t("sommelierChat.aboutDish"), t("sommelierChat.aboutKeep")]
    : dish
      ? [t("sommelierChat.dishRed"), t("sommelierChat.dishCheaper"), t("sommelierChat.dishTemperature")]
      : [t("sommelierChat.tonight"), t("sommelierChat.weekend"), t("sommelierChat.cheese")];

  const send = (text = question.trim()) => {
    if (!text || busy) return;
    setQuestion("");
    setBusy(true);
    const controller = new AbortController();
    abort.current = controller;
    const id = nextId.current++;
    const history = messages
      .filter((message) => message.answer)
      .slice(-MAX_HISTORY)
      .map((message) => ({ question: message.question, answer: message.answer!.answer }));
    setMessages((current) => [...current, { id, question: text }]);
    void askSommelier(
      { question: text, wines: cellar.wines, dish, upcomingMeals, options, locale: i18n.language, focusWineId: focusWine?.id, history },
      llmSettings,
      controller.signal,
    )
      .then((answer) => setMessages((current) => current.map((row) => (row.id === id ? { ...row, answer } : row))))
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          setMessages((current) => current.filter((row) => row.id !== id));
          return;
        }
        const detail = providerMessage(error);
        const message = detail ? `${t(fridgeErrorKey(error))} ${t("aiGuide.testDetail", { detail })}` : t(fridgeErrorKey(error));
        setMessages((current) => current.map((row) => (row.id === id ? { ...row, error: message } : row)));
      })
      .finally(() => setBusy(false));
  };

  // A question prepared by another screen ("Ask about this wine") is sent once.
  useEffect(() => {
    const prepared = route.params?.question?.trim();
    if (!prepared || asked.current || !hasKey || !cellar.ready) return;
    asked.current = true;
    send(prepared);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasKey, cellar.ready]);

  useEffect(() => () => abort.current?.abort(), []);

  const wineChip = (wine: Wine) => (
    <Pressable key={wine.id} accessibilityRole="button" onPress={() => navigation.navigate("WineDetail", { id: wine.id })}
      style={({ pressed }) => [styles.wineChip, { backgroundColor: colors.backgroundElevated, borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}>
      <View style={[styles.dot, { backgroundColor: wineSwatches[wine.color] }]} />
      <AppText variant="caption" style={styles.chipText} numberOfLines={1}>{wineTitle(wine)}</AppText>
    </Pressable>
  );

  const theirBubble = isDark ? "#2C2C2E" : "#E9E9EB";

  return (
    <Screen scroll={false} contentStyle={styles.screen} header={<ScreenHeader title={t("cellar.sommelier")} onBack={() => navigation.goBack()} />}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={insets.top + 56}>
        <ScrollView
          ref={scroll}
          style={styles.flex}
          contentContainerStyle={styles.thread}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
        >
          {/* What the cellar suggests on its own, even offline. */}
          {dish || focusWine || toOpen.length ? (
            <GlassPanel style={styles.context}>
              <View style={styles.contextHeader}>
                <AppText muted variant="caption" style={[styles.contextLabel, styles.flex]} numberOfLines={1}>
                  {focusWine ? t("sommelierChat.aboutWine") : dish ? `${t("cellar.forDish")} · ${dish.title}` : t("cellar.toOpen")}
                </AppText>
                {focusWine ? null : (
                  <Pressable accessibilityRole="button" accessibilityLabel={t("sommelierChat.changeDish")} hitSlop={10} onPress={() => setPicking(true)}>
                    <AppText variant="label" style={{ color: colors.primaryStrong }}>{dish ? t("sommelierChat.change") : t("sommelierChat.chooseDish")}</AppText>
                  </Pressable>
                )}
              </View>
              {(focusWine ? [{ wine: focusWine, level: undefined, reasons: [] as string[] }] : dish ? pairings : toOpen.map((wine) => ({ wine, level: undefined, reasons: [] as string[] }))).map((row) => {
                const tone = row.level ? LEVEL_TONES[row.level as keyof typeof LEVEL_TONES][isDark ? "dark" : "light"] : null;
                return (
                  <Pressable key={row.wine.id} accessibilityRole="button" onPress={() => navigation.navigate("WineDetail", { id: row.wine.id })}
                    style={({ pressed }) => [styles.contextRow, { opacity: pressed ? 0.7 : 1 }]}>
                    <WineBottle color={row.wine.color} height={40} />
                    <View style={styles.contextCopy}>
                      <AppText variant="label" numberOfLines={1}>{wineTitle(row.wine)}</AppText>
                      {row.reasons.length ? (
                        <AppText muted variant="caption" numberOfLines={1}>{row.reasons.slice(0, 1).map((reason) => t(`cellar.why_${reason}`)).join(" ")}</AppText>
                      ) : null}
                    </View>
                    {tone && row.level ? (
                      <View style={[styles.level, { backgroundColor: tone[0] }]}>
                        <AppText variant="caption" style={[styles.levelText, { color: tone[1] }]}>{t(`cellar.level_${row.level}`)}</AppText>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
              {dish && !pairings.length ? (
                <AppText muted variant="caption">{cellar.wines.some((wine) => wine.quantity > 0) ? t("cellar.noPairing") : t("cellar.emptyForPairing")}</AppText>
              ) : null}
            </GlassPanel>
          ) : null}

          {!hasKey ? (
            <GlassPanel style={styles.context}>
              <AppText variant="label">{t("aiGuide.cardTitle")}</AppText>
              <AppText muted>{t("aiGuide.cardBody")}</AppText>
              <PrimaryButton label={t("aiGuide.open")} icon={KeyRound} onPress={() => navigation.navigate("Settings", { section: "assistant" })} />
            </GlassPanel>
          ) : null}

          {messages.map((message) => (
            <View key={message.id} style={styles.pair}>
              <View style={[styles.bubble, styles.mine, { backgroundColor: colors.primary }]}>
                <AppText style={{ color: colors.textInverted }}>{message.question}</AppText>
              </View>
              {message.answer ? (
                <View style={styles.theirs}>
                  <View style={[styles.bubble, styles.theirBubble, { backgroundColor: theirBubble }]}>
                    <AppText selectable>{message.answer.answer}</AppText>
                  </View>
                  {message.answer.wines.length ? <View style={styles.chips}>{message.answer.wines.map(wineChip)}</View> : null}
                </View>
              ) : message.error ? (
                <View style={[styles.bubble, styles.theirBubble, { backgroundColor: theirBubble }]}>
                  <AppText style={{ color: colors.danger }}>{message.error}</AppText>
                </View>
              ) : (
                <View accessibilityLabel={t("sommelierChat.thinking")} style={[styles.bubble, styles.theirBubble, styles.typing, { backgroundColor: theirBubble }]}>
                  {[0, 1, 2].map((dot) => <View key={dot} style={[styles.typingDot, { backgroundColor: colors.textMuted }]} />)}
                </View>
              )}
            </View>
          ))}

          {hasKey && !messages.length ? (
            <View style={styles.suggestions}>
              {suggestions.map((suggestion) => (
                <Pressable key={suggestion} accessibilityRole="button" onPress={() => send(suggestion)}
                  style={({ pressed }) => [styles.suggestion, { borderColor: colors.primary, opacity: pressed ? 0.7 : 1 }]}>
                  <AppText variant="caption" style={{ color: colors.primaryStrong, fontWeight: "600" }}>{suggestion}</AppText>
                </Pressable>
              ))}
            </View>
          ) : null}
        </ScrollView>

        {hasKey ? (
          <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
            <GlassSurface style={[styles.inputBar, { borderColor: colors.border }]}>
              <View style={styles.inputIcon}>
                <WineIcon size={18} color={colors.textMuted} />
              </View>
              <TextInput
                accessibilityLabel={t("cellar.askLabel")}
                value={question}
                onChangeText={setQuestion}
                placeholder={t("sommelierChat.placeholder")}
                placeholderTextColor={colors.textMuted}
                selectionColor={colors.primary}
                style={[styles.input, { color: colors.text }]}
                multiline
                maxLength={600}
                onSubmitEditing={() => send()}
                blurOnSubmit
                returnKeyType="send"
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={busy ? t("common.cancel") : t("cellar.ask")}
                disabled={!busy && !question.trim()}
                onPress={() => (busy ? abort.current?.abort() : send())}
                style={({ pressed }) => [styles.send, { backgroundColor: busy || question.trim() ? colors.primary : colors.border, opacity: pressed ? 0.8 : 1 }]}
              >
                {busy ? <Square size={14} color={colors.textInverted} fill={colors.textInverted} /> : <ArrowUp size={18} color={colors.textInverted} strokeWidth={2.6} />}
              </Pressable>
            </GlassSurface>
          </View>
        ) : null}
      </KeyboardAvoidingView>
      <AppSheet visible={picking} title={t("sommelierChat.changeDish")} onClose={() => setPicking(false)}>
        <View style={styles.picker}>
          <Pressable accessibilityRole="button" onPress={() => choose({ none: true })} style={({ pressed }) => [styles.pickRow, { borderColor: colors.border, opacity: pressed ? 0.6 : 1 }]}>
            <AppText variant="label">{t("sommelierChat.noDish")}</AppText>
          </Pressable>
          {upcoming.length ? <AppText muted variant="caption" style={styles.contextLabel}>{t("sommelierChat.upcoming")}</AppText> : null}
          {upcoming.map((meal) => (
            <Pressable key={meal.key} accessibilityRole="button" onPress={() => choose({ recipeId: meal.recipeId, mealTitle: meal.title })}
              style={({ pressed }) => [styles.pickRow, { borderColor: colors.border, opacity: pressed ? 0.6 : 1 }]}>
              <AppText variant="label" numberOfLines={1}>{meal.title}</AppText>
              <AppText muted variant="caption">{`${new Date(`${meal.date}T12:00:00`).toLocaleDateString(i18n.language, { weekday: "long", day: "numeric" })} · ${t(`kitchen.${meal.slot}`)}`}</AppText>
            </Pressable>
          ))}
          <AppText muted variant="caption" style={styles.contextLabel}>{t("sommelierChat.recipes")}</AppText>
          <TextInput
            accessibilityLabel={t("common.search")}
            value={pickQuery}
            onChangeText={setPickQuery}
            placeholder={t("common.search")}
            placeholderTextColor={colors.textMuted}
            style={[styles.pickSearch, { color: colors.text, backgroundColor: colors.chip }]}
          />
          {pickable.map((recipe) => (
            <Pressable key={recipe.id} accessibilityRole="button" onPress={() => choose({ recipeId: recipe.id ?? undefined })}
              style={({ pressed }) => [styles.pickRow, { borderColor: colors.border, opacity: pressed ? 0.6 : 1 }]}>
              <AppText variant="label" numberOfLines={1}>{recipe.name}</AppText>
            </Pressable>
          ))}
        </View>
      </AppSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingBottom: 0, paddingHorizontal: 0 },
  flex: { flex: 1 },
  thread: { gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.md },
  context: { gap: spacing.xs, padding: spacing.md, marginBottom: spacing.xs },
  contextHeader: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  picker: { gap: spacing.xs },
  pickRow: { paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, gap: 2 },
  pickSearch: { minHeight: 44, borderRadius: 12, paddingHorizontal: 12, fontSize: 16 },
  contextLabel: { fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  contextRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 48 },
  contextCopy: { flex: 1, minWidth: 0, gap: 1 },
  level: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  levelText: { fontWeight: "700" },
  pair: { gap: 6 },
  bubble: { maxWidth: "82%", paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20 },
  mine: { alignSelf: "flex-end", borderBottomRightRadius: 6 },
  theirs: { alignSelf: "flex-start", maxWidth: "88%", gap: 6 },
  theirBubble: { alignSelf: "flex-start", borderBottomLeftRadius: 6 },
  typing: { flexDirection: "row", gap: 5, paddingVertical: 14 },
  typingDot: { width: 7, height: 7, borderRadius: 4, opacity: 0.6 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  wineChip: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 32, paddingHorizontal: 10, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, maxWidth: "100%" },
  chipText: { fontWeight: "600", flexShrink: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  suggestions: { alignItems: "flex-end", gap: spacing.xs, marginTop: spacing.sm },
  suggestion: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, maxWidth: "85%" },
  composer: { paddingHorizontal: spacing.md, paddingTop: spacing.xs },
  inputBar: { flexDirection: "row", alignItems: "flex-end", gap: spacing.xs, borderRadius: 24, borderWidth: StyleSheet.hairlineWidth, paddingLeft: 14, paddingRight: 6, paddingVertical: 6, minHeight: 48 },
  input: { flex: 1, fontSize: 17, lineHeight: 22, maxHeight: 120, paddingTop: Platform.OS === "ios" ? 7 : 4, paddingBottom: Platform.OS === "ios" ? 7 : 4, marginBottom: 2 },
  inputIcon: { height: 36, justifyContent: "center" },
  send: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", marginBottom: 1 },
});

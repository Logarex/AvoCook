import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Minus, Pencil, Plus, Printer, Sparkles, Star, Trash2, Wine as WineIcon } from "lucide-react-native";
import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Platform, Pressable, StyleSheet, View } from "react-native";
import { AppSheet } from "../../components/AppSheet";
import { AppText } from "../../components/AppText";
import { GlassPanel } from "../../components/GlassPanel";
import { IconButton } from "../../components/IconButton";
import { PrimaryButton } from "../../components/PrimaryButton";
import { Screen } from "../../components/Screen";
import { ScreenHeader } from "../../components/ScreenHeader";
import { StarRating } from "../../components/StarRating";
import { TextField } from "../../components/TextField";
import { bottleValue, wineMoves, wineStage, wineTitle } from "../../features/cellar/cellar";
import { recipesForWine } from "../../features/cellar/pairing";
import { qrLabelsHtml } from "../../features/cellar/qrLabels";
import { useCellar } from "../../features/cellar/useCellar";
import { localDate } from "../../features/kitchen/kitchen";
import { useRecipes } from "../../features/recipes/RecipesProvider";
import type { RootStackParamList } from "../../navigation/types";
import { radius, spacing, wineSwatches } from "../../theme/colors";
import { useAppTheme } from "../../theme/ThemeProvider";
import { StageBadge, WindowBar, WineBottle, useWineSubtitle } from "./cellarUi";
import { useMoney } from "./CellarView";

type Props = NativeStackScreenProps<RootStackParamList, "WineDetail">;

export function WineDetailScreen({ navigation, route }: Props) {
  const { t, i18n } = useTranslation();
  const { colors } = useAppTheme();
  const cellar = useCellar();
  const { recipes } = useRecipes();
  const money = useMoney();
  const subtitle = useWineSubtitle();
  const wine = cellar.wines.find((row) => row.id === route.params.id);
  const [tasting, setTasting] = useState<{ rating: number; notes: string } | null>(null);
  const pairs = useMemo(() => (wine ? recipesForWine(wine, recipes) : []), [wine, recipes]);
  const fail = () => Alert.alert(t("common.error"), t("cellar.actionError"));

  if (!wine) {
    return (
      <Screen header={<ScreenHeader title={t("cellar.title")} onBack={() => navigation.goBack()} />}>
        <AppText muted>{cellar.ready ? t("cellar.notFound") : t("common.loading")}</AppText>
      </Screen>
    );
  }

  const stage = wineStage(wine);
  const value = bottleValue(wine);
  const history = wineMoves({ wines: cellar.wines, moves: cellar.moves }, wine.id, 12);
  const lastTasting = wine.tastings?.[wine.tastings.length - 1];

  const openBottle = () => {
    void cellar.open(wine.id).then(() => setTasting({ rating: 0, notes: "" })).catch(fail);
  };

  const printLabel = async () => {
    const html = qrLabelsHtml([wine], true, wineTitle(wine));
    if (Platform.OS === "ios") await Print.printAsync({ html });
    else {
      const result = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(result.uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf" });
    }
  };

  const confirmDelete = () =>
    Alert.alert(t("cellar.deleteTitle"), t("cellar.deleteBody", { name: wineTitle(wine) }), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("common.delete"),
        style: "destructive",
        onPress: () => void cellar.remove(wine.id).then(() => navigation.goBack()).catch(fail),
      },
    ]);

  return (
    <Screen
      contentStyle={styles.content}
      header={
        <ScreenHeader
          title=""
          onBack={() => navigation.goBack()}
          actions={
            <>
              <IconButton icon={Printer} label={t("cellar.printQr")} onPress={() => void printLabel().catch(fail)} />
              <IconButton icon={Pencil} label={t("common.edit")} onPress={() => navigation.navigate("WineEditor", { id: wine.id })} />
            </>
          }
        />
      }
    >
      <View style={[styles.hero, { backgroundColor: `${wineSwatches[wine.color]}33` }]}>
        <WineBottle color={wine.color} height={150} />
      </View>
      <View style={styles.titleBlock}>
        <AppText variant="title">{wineTitle(wine)}</AppText>
        <AppText muted>{subtitle(wine)}</AppText>
        {wine.grapes?.length ? <AppText muted variant="caption">{wine.grapes.join(", ")}</AppText> : null}
        <StageBadge stage={stage} />
      </View>

      <View style={styles.stats}>
        <GlassPanel style={styles.stat}>
          <AppText muted variant="caption">{t("cellar.inCellar")}</AppText>
          <View style={styles.stepper}>
            <Pressable accessibilityRole="button" accessibilityLabel={t("cellar.oneLess")} hitSlop={8} disabled={!wine.quantity}
              onPress={() => void cellar.setQuantity(wine.id, wine.quantity - 1).catch(fail)}
              style={[styles.stepButton, { backgroundColor: colors.chip, opacity: wine.quantity ? 1 : 0.4 }]}>
              <Minus size={16} color={colors.primaryStrong} />
            </Pressable>
            <AppText variant="subtitle" style={styles.tabular}>{wine.quantity}</AppText>
            <Pressable accessibilityRole="button" accessibilityLabel={t("cellar.oneMore")} hitSlop={8}
              onPress={() => void cellar.setQuantity(wine.id, wine.quantity + 1).catch(fail)}
              style={[styles.stepButton, { backgroundColor: colors.chip }]}>
              <Plus size={16} color={colors.primaryStrong} />
            </Pressable>
          </View>
        </GlassPanel>
        {value !== undefined ? (
          <GlassPanel style={styles.stat}>
            <AppText muted variant="caption">{wine.value ? t("cellar.valuePerBottle") : t("cellar.paidPerBottle")}</AppText>
            <AppText variant="subtitle">{money(value)}</AppText>
            {wine.value ? <AppText muted variant="caption">{t(`cellar.source_${wine.value.source}`)}</AppText> : null}
          </GlassPanel>
        ) : null}
        {wine.location ? (
          <GlassPanel style={styles.stat}>
            <AppText muted variant="caption">{t("cellar.location")}</AppText>
            <AppText variant="label" numberOfLines={2}>{wine.location}</AppText>
          </GlassPanel>
        ) : null}
      </View>

      <GlassPanel style={styles.panel}>
        <View style={styles.rowBetween}>
          <AppText variant="label">{t("cellar.window")}</AppText>
          {wine.window ? <AppText muted variant="caption">{t(`cellar.source_${wine.window.source}`)}</AppText> : null}
        </View>
        {wine.window ? <WindowBar wine={wine} /> : <AppText muted>{t("cellar.windowUnknown")}</AppText>}
      </GlassPanel>

      <View style={styles.buttons}>
        <PrimaryButton label={t("cellar.openBottle")} icon={WineIcon} disabled={!wine.quantity} onPress={openBottle} style={styles.grow} />
        <PrimaryButton label={t("cellar.addTasting")} icon={Star} variant="secondary" onPress={() => setTasting({ rating: 0, notes: "" })} style={styles.grow} />
      </View>

      {pairs.length ? (
        <View style={styles.section}>
          <AppText variant="subtitle">{t("cellar.withRecipes")}</AppText>
          <View style={styles.chips}>
            {pairs.map((recipe) => (
              <Pressable key={recipe.id ?? recipe.name} accessibilityRole="button" onPress={() => recipe.id && navigation.navigate("RecipeDetail", { id: recipe.id })}
                style={[styles.recipeChip, { backgroundColor: colors.chip }]}>
                <AppText variant="label" style={{ color: colors.primaryStrong }} numberOfLines={1}>{recipe.name}</AppText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
      <PrimaryButton label={t("cellar.askAboutWine")} icon={Sparkles} variant="ghost"
        onPress={() => navigation.navigate("Sommelier", { question: t("cellar.askAboutWineQuestion", { name: wineTitle(wine) }) })} />

      {wine.tastings?.length ? (
        <View style={styles.section}>
          <AppText variant="subtitle">{t("cellar.tastings")}</AppText>
          {[...wine.tastings].reverse().map((row) => (
            <GlassPanel key={row.id} style={styles.panel}>
              <View style={styles.rowBetween}>
                <AppText variant="label">{new Date(`${row.date}T12:00:00`).toLocaleDateString(i18n.language)}</AppText>
                {row.rating ? <StarRating rating={row.rating} size={16} /> : null}
              </View>
              {row.notes ? <AppText>{row.notes}</AppText> : null}
            </GlassPanel>
          ))}
        </View>
      ) : null}
      {wine.notes ? (
        <GlassPanel style={styles.panel}>
          <AppText variant="label">{t("cellar.notes")}</AppText>
          <AppText>{wine.notes}</AppText>
        </GlassPanel>
      ) : null}

      {history.length ? (
        <View style={styles.section}>
          <AppText variant="subtitle">{t("cellar.book")}</AppText>
          <GlassPanel style={styles.panel}>
            {history.map((move) => (
              <View key={move.id} style={styles.rowBetween}>
                <AppText>{`${move.delta > 0 ? "+" : ""}${move.delta} · ${t(`cellar.reason_${move.reason}`)}`}</AppText>
                <AppText muted variant="caption">{new Date(`${move.date}T12:00:00`).toLocaleDateString(i18n.language)}</AppText>
              </View>
            ))}
          </GlassPanel>
        </View>
      ) : null}
      {lastTasting === undefined && wine.barcode ? <AppText muted variant="caption">{t("cellar.barcode", { code: wine.barcode })}</AppText> : null}
      <PrimaryButton label={t("cellar.delete")} icon={Trash2} variant="danger-secondary" onPress={confirmDelete} />

      <AppSheet visible={Boolean(tasting)} title={t("cellar.addTasting")} onClose={() => setTasting(null)}>
        {tasting ? (
          <View style={styles.sheet}>
            <StarRating rating={tasting.rating} interactive size={32} onRatingChange={(rating: number) => setTasting({ ...tasting, rating })} />
            <TextField label={t("cellar.tastingNotes")} value={tasting.notes} multiline onChangeText={(notes: string) => setTasting({ ...tasting, notes })} placeholder={t("cellar.tastingPlaceholder")} />
            <PrimaryButton label={t("common.save")} onPress={() => {
              const next = tasting;
              setTasting(null);
              if (!next.rating && !next.notes.trim()) return;
              void cellar.taste(wine.id, { date: localDate(), rating: next.rating, notes: next.notes.trim().slice(0, 4000) }).catch(fail);
            }} />
          </View>
        ) : null}
      </AppSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingBottom: spacing.xxl },
  hero: { alignItems: "center", justifyContent: "center", paddingVertical: spacing.lg, borderRadius: radius.lg },
  titleBlock: { gap: 4 },
  stats: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  stat: { flexGrow: 1, flexBasis: 100, gap: 4, padding: spacing.sm },
  stepper: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  stepButton: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  tabular: { fontVariant: ["tabular-nums"], minWidth: 24, textAlign: "center" },
  panel: { gap: spacing.sm, padding: spacing.md },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  buttons: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  grow: { flex: 1, minWidth: 140 },
  section: { gap: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  recipeChip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, justifyContent: "center", maxWidth: "100%" },
  sheet: { gap: spacing.md },
});

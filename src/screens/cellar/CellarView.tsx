import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import {
  Camera,
  ChevronRight,
  FileSpreadsheet,
  History,
  FileText,
  Pencil,
  Printer,
  ScanBarcode,
  Share2,
  Sparkles,
  Wine as WineIcon,
} from "lucide-react-native";
import React, { useCallback, useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { ActionMenu } from "../../components/ActionMenu";
import { AppSheet } from "../../components/AppSheet";
import { AppText } from "../../components/AppText";
import { DisclosureSection } from "../../components/DisclosureSection";
import { EmptyState } from "../../components/EmptyState";
import { GlassPanel } from "../../components/GlassPanel";
import { PrimaryButton } from "../../components/PrimaryButton";
import { SearchField } from "../../components/SearchField";
import { foldAppellation } from "../../features/cellar/appellations";
import { cellarSummary, STAGE_ORDER, wineMoves, winesToOpen, wineStage, wineTitle } from "../../features/cellar/cellar";
import { cellarToCsv, type CsvField } from "../../features/cellar/cellarCsv";
import { qrLabelsHtml } from "../../features/cellar/qrLabels";
import { WINE_COLORS, type CellarImportMode, type WineColor, type WineStage } from "../../features/cellar/types";
import { useCellar } from "../../features/cellar/useCellar";
import type { RootStackParamList } from "../../navigation/types";
import { radius, spacing } from "../../theme/colors";
import { useAppTheme } from "../../theme/ThemeProvider";
import { STAGE_BAR, WineBottle, WineRow } from "./cellarUi";
import { useBottomSearch } from "../../features/search/BottomSearch";
import { useInventoryFocus } from "../../features/pantry/usePantryInventory";

type Navigation = NativeStackNavigationProp<RootStackParamList>;

export function useMoney() {
  const { i18n } = useTranslation();
  return (amount: number) => {
    try {
      return new Intl.NumberFormat(i18n.language, { style: "currency", currency: currencyFor(i18n.language), maximumFractionDigits: amount >= 100 ? 0 : 2 }).format(amount);
    } catch {
      return `${Math.round(amount)}`;
    }
  };
}

/** Danish users pay in kroner; the other app languages in euros by default. */
export const currencyFor = (language: string) => (language.startsWith("da") ? "DKK" : "EUR");

/** The add sheet: label, barcode or sticker, invoice, spreadsheet or by hand. */
export function AddWineSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const navigation = useNavigation<Navigation>();
  const { colors } = useAppTheme();
  const options: { mode: CellarImportMode | "manual"; icon: typeof Camera; title: string; body: string }[] = [
    { mode: "label", icon: Camera, title: t("cellar.addLabel"), body: t("cellar.addLabelHelp") },
    { mode: "barcode", icon: ScanBarcode, title: t("cellar.addBarcode"), body: t("cellar.addBarcodeHelp") },
    { mode: "invoice", icon: FileText, title: t("cellar.addInvoice"), body: t("cellar.addInvoiceHelp") },
    { mode: "file", icon: FileSpreadsheet, title: t("cellar.addFile"), body: t("cellar.addFileHelp") },
    { mode: "manual", icon: Pencil, title: t("cellar.addManual"), body: t("cellar.addManualHelp") },
  ];
  return (
    <AppSheet visible={visible} title={t("cellar.addTitle")} onClose={onClose}>
      <View style={styles.sheetList}>
        {options.map(({ mode, icon: Icon, title, body }) => (
          <Pressable
            key={mode}
            accessibilityRole="button"
            accessibilityLabel={title}
            accessibilityHint={body}
            onPress={() => {
              onClose();
              if (mode === "manual") navigation.navigate("WineEditor");
              else navigation.navigate("CellarImport", { mode });
            }}
            style={({ pressed }) => [styles.sheetOption, { backgroundColor: pressed ? colors.chip : colors.surfaceGlass, borderColor: colors.border }]}
          >
            <View style={[styles.sheetIcon, { backgroundColor: colors.chip }]}>
              <Icon size={22} color={colors.primaryStrong} />
            </View>
            <View style={styles.sheetCopy}>
              <AppText variant="label">{title}</AppText>
              <AppText muted variant="caption">{body}</AppText>
            </View>
          </Pressable>
        ))}
      </View>
    </AppSheet>
  );
}

/** The cellar: summary, bottles to open, the full list and the cellar book. */
export function CellarView() {
  const { t } = useTranslation();
  const navigation = useNavigation<Navigation>();
  const { colors } = useAppTheme();
  const cellar = useCellar();
  const money = useMoney();
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(24);
  const changeQuery = useCallback((value: string) => { setLimit(24); setQuery(value); }, []);
  const deferredQuery = useDeferredValue(query);
  // Keeps the bottles shared through Pantry fresh while the cellar is on screen.
  useInventoryFocus(true);
  const searchAtBottom = useBottomSearch({ placeholder: t("cellar.search"), value: query, onChangeText: changeQuery });
  const [color, setColor] = useState<WineColor | "all">("all");
  const [adding, setAdding] = useState(false);
  const summary = useMemo(() => cellarSummary(cellar.wines), [cellar.wines]);
  const toOpen = useMemo(() => winesToOpen(cellar.wines), [cellar.wines]);
  const searchIndex = useMemo(() => cellar.wines.map((wine) => ({
    wine,
    text: foldAppellation([wine.name, wine.producer, wine.appellation, wine.region, wine.location, wine.vintage, wine.grapes?.join(" ")].filter(Boolean).join(" ")),
  })), [cellar.wines]);
  const filtered = useMemo(() => {
    const folded = foldAppellation(deferredQuery);
    return searchIndex.filter(({ wine, text }) => (color === "all" || wine.color === color) && (!folded || text.includes(folded))).map(({ wine }) => wine);
  }, [searchIndex, deferredQuery, color]);
  const inCellar = useMemo(() => filtered.filter((wine) => wine.quantity > 0), [filtered]);
  const finished = useMemo(() => filtered.filter((wine) => wine.quantity === 0), [filtered]);
  const groups = useMemo(() => STAGE_ORDER.map((stage) => ({ stage, wines: inCellar.filter((wine) => wineStage(wine) === stage) })).filter((group) => group.wines.length), [inCellar]);
  const visibleGroups = useMemo(() => {
    let remaining = limit;
    return groups.flatMap((group) => {
      const wines = group.wines.slice(0, remaining);
      remaining -= wines.length;
      return wines.length ? [{ ...group, wines }] : [];
    });
  }, [groups, limit]);
  const visibleFinished = finished.slice(0, limit);
  const moves = useMemo(() => wineMoves({ wines: cellar.wines, moves: cellar.moves }, undefined, 1), [cellar.wines, cellar.moves]);
  const lastMove = moves[0];
  const lastWine = lastMove ? cellar.wines.find((wine) => wine.id === lastMove.wineId) : undefined;
  const presentColors = WINE_COLORS.filter((value) => cellar.wines.some((wine) => wine.color === value));

  const fail = () => Alert.alert(t("common.error"), t("cellar.actionError"));

  const exportCsv = async () => {
    const labels = Object.fromEntries(
      (["name", "producer", "appellation", "region", "country", "color", "vintage", "quantity", "size", "price", "value", "location", "grapes", "from", "until", "stage", "barcode", "notes"] as (CsvField | "stage")[])
        .map((field) => [field, t(`cellar.csv_${field}`)]),
    ) as Record<CsvField | "stage", string>;
    const csv = cellarToCsv(cellar.wines, labels, (stage) => t(`cellar.stage_${stage}`), (value) => t(`cellar.color_${value}`));
    const file = new File(Paths.cache, `avocook-cellar-${new Date().toISOString().slice(0, 10)}.csv`);
    if (file.exists) file.delete();
    file.create();
    file.write(csv);
    await Sharing.shareAsync(file.uri, { mimeType: "text/csv", UTI: "public.comma-separated-values-text" });
  };

  const printLabels = async (perBottle: boolean) => {
    const wines = cellar.wines.filter((wine) => wine.quantity > 0);
    if (!wines.length) return;
    const html = qrLabelsHtml(wines, perBottle, t("cellar.qrTitle"));
    if (Platform.OS === "ios") await Print.printAsync({ html });
    else {
      const result = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(result.uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf" });
    }
  };

  if (!cellar.ready) return null;

  const header = (
    <View style={styles.headerActions}>
      <PrimaryButton label={t("cellar.add")} icon={WineIcon} onPress={() => setAdding(true)} numberOfLines={1} />
      <View style={styles.actions}>
        <PrimaryButton label={t("cellar.sommelier")} icon={Sparkles} variant="secondary" onPress={() => navigation.navigate("Sommelier")} style={styles.grow} numberOfLines={1} />
        {cellar.wines.length ? (
          <ActionMenu
            label={t("cellar.more")}
            actions={[
              { id: "csv", label: t("cellar.exportCsv"), icon: Share2, onPress: () => void exportCsv().catch(fail) },
              { id: "qr", label: t("cellar.printQrWines"), icon: Printer, onPress: () => void printLabels(false).catch(fail) },
              { id: "qrBottles", label: t("cellar.printQrBottles"), icon: Printer, onPress: () => void printLabels(true).catch(fail) },
            ]}
          />
        ) : null}
      </View>
    </View>
  );

  if (!cellar.wines.length) {
    return (
      <View style={styles.wrap}>
        <EmptyState icon={WineIcon} title={t("cellar.emptyTitle")} body={t("cellar.emptyBody")} />
        {header}
        <AddWineSheet visible={adding} onClose={() => setAdding(false)} />
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <GlassPanel style={styles.summary}>
        <View style={styles.summaryTop}>
          <View style={styles.summaryBlock}>
            <AppText muted variant="caption">{t("cellar.title")}</AppText>
            <AppText variant="title" style={styles.bigNumber}>{t("cellar.bottles", { count: summary.bottles })}</AppText>
            <AppText muted variant="caption">{t("cellar.references", { count: summary.references })}</AppText>
          </View>
          {summary.valuedBottles ? (
            <View style={[styles.summaryBlock, styles.alignEnd]}>
              <AppText muted variant="caption">{t("cellar.estimatedValue")}</AppText>
              <AppText variant="subtitle">{money(summary.value)}</AppText>
              {summary.valuedBottles < summary.bottles ? (
                <AppText muted variant="caption">{t("cellar.valuedShare", { count: summary.valuedBottles })}</AppText>
              ) : null}
            </View>
          ) : null}
        </View>
        <View style={styles.stageBar} accessible accessibilityLabel={STAGE_ORDER.filter((stage) => summary.stages[stage]).map((stage) => `${t(`cellar.stage_${stage}`)} ${summary.stages[stage]}`).join(", ")}>
          {STAGE_ORDER.slice().reverse().filter((stage) => summary.stages[stage]).map((stage) => (
            <View key={stage} style={{ flex: summary.stages[stage], backgroundColor: STAGE_BAR[stage] }} />
          ))}
        </View>
        <View style={styles.legend}>
          {(["wait", "ready", "peak", "drinkSoon", "past", "unknown"] as WineStage[]).filter((stage) => summary.stages[stage]).map((stage) => (
            <View key={stage} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: STAGE_BAR[stage] }]} />
              <AppText variant="caption">{t(`cellar.stage_${stage}`)} {summary.stages[stage]}</AppText>
            </View>
          ))}
        </View>
      </GlassPanel>

      {header}

      {toOpen.length ? (
        <View style={styles.section}>
          <AppText variant="subtitle">{t("cellar.toOpen")}</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cards}>
            {toOpen.map((wine) => {
              const stage = wineStage(wine);
              return (
                <Pressable
                  key={wine.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${wineTitle(wine)}, ${t(`cellar.stage_${stage}`)}`}
                  onPress={() => navigation.navigate("WineDetail", { id: wine.id })}
                  style={({ pressed }) => [styles.card, { backgroundColor: colors.backgroundElevated, borderColor: colors.border, opacity: pressed ? 0.75 : 1 }]}
                >
                  <WineBottle color={wine.color} height={84} />
                  <AppText variant="label" numberOfLines={2} style={styles.cardTitle}>{wine.name}</AppText>
                  <AppText variant="caption" style={{ color: stage === "peak" ? colors.text : colors.warning, fontWeight: "600" }}>
                    {[wine.vintage, `×${wine.quantity}`].filter(Boolean).join(" · ")}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      <View style={styles.section}>
        {searchAtBottom ? null : <SearchField value={query} onChangeText={changeQuery} placeholder={t("cellar.search")} />}
        {presentColors.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {(["all", ...presentColors] as (WineColor | "all")[]).map((value) => {
              const selected = value === color;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => { setLimit(24); setColor(value); }}
                  style={[styles.chip, { backgroundColor: selected ? colors.text : colors.surfaceGlassStrong, borderColor: colors.border }]}
                >
                  <AppText variant="caption" style={{ color: selected ? colors.background : colors.text, fontWeight: selected ? "700" : "500" }}>
                    {value === "all" ? t("cellar.all") : t(`cellar.color_${value}`)}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </View>

      {visibleGroups.map(({ stage, wines }) => (
        <View key={stage} style={styles.section}>
          <AppText variant="label" muted>{t(`cellar.stage_${stage}`)}</AppText>
          <GlassPanel style={styles.list}>
            {wines.map((wine, index) => (
              <WineRow key={wine.id} wine={wine} last={index === wines.length - 1} onPress={() => navigation.navigate("WineDetail", { id: wine.id })} />
            ))}
          </GlassPanel>
        </View>
      ))}
      {!filtered.length ? <AppText muted>{t("cellar.noMatch")}</AppText> : null}

      {inCellar.length > limit ? <PrimaryButton label={t("cellar.moreWines")} variant="ghost" onPress={() => setLimit((value) => value + 24)} /> : null}

      {finished.length ? (
        <DisclosureSection title={t("cellar.finished", { count: finished.length })}>
          <GlassPanel style={styles.list}>
            {visibleFinished.map((wine, index) => (
              <WineRow key={wine.id} wine={wine} last={index === visibleFinished.length - 1} onPress={() => navigation.navigate("WineDetail", { id: wine.id })} />
            ))}
          </GlassPanel>
          {finished.length > limit ? <PrimaryButton label={t("cellar.moreWines")} variant="ghost" onPress={() => setLimit((value) => value + 24)} /> : null}
        </DisclosureSection>
      ) : null}

      {moves.length ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate("CellarHistory")}
          style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
        >
          <GlassPanel style={styles.historyLink}>
            <View style={[styles.historyIcon, { backgroundColor: colors.chip }]}>
              <History size={20} color={colors.primaryStrong} />
            </View>
            <View style={styles.grow}>
              <AppText variant="label">{t("cellar.historyTitle")}</AppText>
              {lastMove ? (
                <AppText muted variant="caption" numberOfLines={1}>
                  {t("cellar.historyLast", { delta: lastMove.delta > 0 ? `+${lastMove.delta}` : `−${-lastMove.delta}`, name: lastWine ? wineTitle(lastWine) : "" })}
                </AppText>
              ) : null}
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </GlassPanel>
        </Pressable>
      ) : null}

      <AppText muted variant="caption">{t("cellar.dataNote")}</AppText>

      <AddWineSheet visible={adding} onClose={() => setAdding(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.lg },
  grow: { flex: 1, minWidth: 0 },
  headerActions: { gap: spacing.xs },
  actions: { flexDirection: "row", gap: spacing.xs, alignItems: "center" },
  summary: { gap: spacing.md, padding: spacing.md, borderRadius: radius.lg },
  summaryTop: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md, flexWrap: "wrap" },
  summaryBlock: { gap: 2, flexGrow: 1, flexBasis: 140 },
  alignEnd: { alignItems: "flex-end", flexGrow: 0, flexBasis: "auto" },
  bigNumber: { fontSize: 28, lineHeight: 34 },
  stageBar: { flexDirection: "row", height: 12, borderRadius: 6, overflow: "hidden", gap: 2 },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  section: { gap: spacing.sm },
  cards: { gap: spacing.sm, paddingRight: spacing.md },
  card: { width: 124, alignItems: "center", gap: spacing.xs, padding: spacing.sm, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth },
  cardTitle: { textAlign: "center" },
  chips: { gap: spacing.xs },
  chip: { minHeight: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: "center", borderWidth: StyleSheet.hairlineWidth },
  list: { padding: 0, overflow: "hidden" },
  historyLink: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md },
  historyIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  reminders: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md },
  sheetList: { gap: spacing.sm },
  sheetOption: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, minHeight: 64 },
  sheetIcon: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  sheetCopy: { flex: 1, minWidth: 0, gap: 2 },
});

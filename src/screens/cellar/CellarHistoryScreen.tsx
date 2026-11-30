import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ChevronRight } from "lucide-react-native";
import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, SectionList, StyleSheet, View } from "react-native";
import { AppText } from "../../components/AppText";
import { GlassPanel } from "../../components/GlassPanel";
import { Screen } from "../../components/Screen";
import { ScreenHeader } from "../../components/ScreenHeader";
import { SegmentedControl } from "../../components/SegmentedControl";
import { wineTitle } from "../../features/cellar/cellar";
import { cellarHistory, yearTotals, type HistoryFilter } from "../../features/cellar/cellarHistory";
import { useCellar } from "../../features/cellar/useCellar";
import type { RootStackParamList } from "../../navigation/types";
import { radius, spacing, wineSwatches } from "../../theme/colors";
import { useAppTheme } from "../../theme/ThemeProvider";

type Props = NativeStackScreenProps<RootStackParamList, "CellarHistory">;

/** Every bottle in and out of the cellar, month by month. */
export function CellarHistoryScreen({ navigation }: Props) {
  const { t, i18n } = useTranslation();
  const { colors, isDark } = useAppTheme();
  const cellar = useCellar();
  const [filter, setFilter] = useState<HistoryFilter>("all");
  const year = new Date().getFullYear();
  const totals = useMemo(() => yearTotals(cellar.moves, year), [cellar.moves, year]);
  const sections = useMemo(
    () => cellarHistory(cellar.moves, filter).map((month) => ({ ...month, data: month.moves })),
    [cellar.moves, filter],
  );
  const wines = useMemo(() => new Map(cellar.wines.map((wine) => [wine.id, wine])), [cellar.wines]);
  const monthLabel = (key: string) =>
    new Date(`${key}-15T12:00:00`).toLocaleDateString(i18n.language, { month: "long", year: "numeric" });
  const dayLabel = (date: string) =>
    new Date(`${date}T12:00:00`).toLocaleDateString(i18n.language, { day: "numeric", month: "short" });
  const inTone = isDark ? ["#1F3327", "#A6D8B6"] : ["#DCEFE3", "#1E6B3F"];
  const outTone = isDark ? ["#3A1F26", "#F0B5C2"] : ["#F3E2E6", "#7A2335"];

  return (
    <Screen
      scroll={false}
      contentStyle={styles.content}
      header={<ScreenHeader title={t("cellar.historyTitle")} onBack={() => navigation.goBack()} />}
    >
      <View style={styles.top}>
        <View style={styles.totals}>
          <GlassPanel style={styles.total}>
            <AppText muted variant="caption">{t("cellar.historyIn", { year })}</AppText>
            <AppText variant="subtitle" style={{ color: inTone[1] }}>+{totals.added}</AppText>
          </GlassPanel>
          <GlassPanel style={styles.total}>
            <AppText muted variant="caption">{t("cellar.historyOut", { year })}</AppText>
            <AppText variant="subtitle" style={{ color: outTone[1] }}>−{totals.removed}</AppText>
          </GlassPanel>
        </View>
        <SegmentedControl<HistoryFilter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: t("cellar.historyAll") },
            { value: "in", label: t("cellar.historyInShort") },
            { value: "out", label: t("cellar.historyOutShort") },
          ]}
        />
      </View>
      <SectionList
        sections={sections}
        keyExtractor={(move) => move.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.list}
        initialNumToRender={20}
        ListEmptyComponent={<AppText muted style={styles.empty}>{t("cellar.historyEmpty")}</AppText>}
        renderSectionHeader={({ section }) => (
          <View style={styles.monthHeader}>
            <AppText variant="label" style={styles.month}>{monthLabel(section.key)}</AppText>
            <AppText muted variant="caption">
              {[section.added ? `+${section.added}` : "", section.removed ? `−${section.removed}` : ""].filter(Boolean).join("  ")}
            </AppText>
          </View>
        )}
        renderItem={({ item: move, index, section }) => {
          const wine = wines.get(move.wineId);
          const tone = move.delta > 0 ? inTone : outTone;
          const first = index === 0;
          const last = index === section.data.length - 1;
          const label = wine ? wineTitle(wine) : t("cellar.historyDeleted");
          const reason = t(`cellar.reason_${move.reason}`);
          return (
            <Pressable
              accessibilityRole={wine ? "button" : undefined}
              accessibilityLabel={`${move.delta > 0 ? "+" : "−"}${Math.abs(move.delta)}, ${label}, ${reason}, ${dayLabel(move.date)}`}
              disabled={!wine}
              onPress={() => wine && navigation.navigate("WineDetail", { id: wine.id })}
              style={({ pressed }) => [
                styles.row,
                { backgroundColor: pressed ? colors.chip : colors.backgroundElevated },
                first && styles.rowFirst,
                last && styles.rowLast,
                !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
              ]}
            >
              <View style={[styles.swatch, { backgroundColor: wine ? wineSwatches[wine.color] : colors.border }]} />
              <View style={styles.copy}>
                <AppText variant="label" numberOfLines={1}>{label}</AppText>
                <AppText muted variant="caption" numberOfLines={1}>{`${reason} · ${dayLabel(move.date)}${move.price ? ` · ${move.price} €` : ""}`}</AppText>
              </View>
              <View style={[styles.delta, { backgroundColor: tone[0] }]}>
                <AppText variant="caption" style={[styles.deltaText, { color: tone[1] }]}>
                  {move.delta > 0 ? `+${move.delta}` : `−${-move.delta}`}
                </AppText>
              </View>
              {wine ? <ChevronRight size={16} color={colors.textMuted} /> : null}
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, gap: spacing.sm, paddingBottom: 0 },
  top: { gap: spacing.sm },
  totals: { flexDirection: "row", gap: spacing.sm },
  total: { flex: 1, gap: 2, padding: spacing.sm },
  list: { paddingBottom: spacing.xxl },
  monthHeader: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", paddingTop: spacing.md, paddingBottom: spacing.xs },
  month: { textTransform: "capitalize" },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.sm, minHeight: 58 },
  rowFirst: { borderTopLeftRadius: radius.md, borderTopRightRadius: radius.md },
  rowLast: { borderBottomLeftRadius: radius.md, borderBottomRightRadius: radius.md },
  swatch: { width: 8, height: 30, borderRadius: 4 },
  copy: { flex: 1, minWidth: 0, gap: 1 },
  delta: { minWidth: 40, alignItems: "center", borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3 },
  deltaText: { fontWeight: "700", fontVariant: ["tabular-nums"] },
  empty: { paddingTop: spacing.lg, textAlign: "center" },
});

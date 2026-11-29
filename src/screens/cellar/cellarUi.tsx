import { ChevronRight } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { AppText } from "../../components/AppText";
import { wineStage, wineTitle } from "../../features/cellar/cellar";
import type { Wine, WineColor, WineStage } from "../../features/cellar/types";
import { radius, spacing, wineSwatches } from "../../theme/colors";
import { useAppTheme } from "../../theme/ThemeProvider";

const GLASS: Record<WineColor, { body: string; capsule: string }> = {
  red: { body: "#4E1520", capsule: "#8C2F40" },
  white: { body: "#A9A862", capsule: "#E9E2C8" },
  rose: { body: "#E5A49C", capsule: "#F4D7D2" },
  sparkling: { body: "#2F4A2A", capsule: "#D4AF37" },
  sweet: { body: "#C98F2A", capsule: "#7A2335" },
  fortified: { body: "#3B2418", capsule: "#B0743A" },
};

/** A small drawn bottle, coloured like the wine. */
export function WineBottle({ color, height = 72 }: { color: WineColor; height?: number }) {
  const glass = GLASS[color];
  return (
    <Svg width={(height * 40) / 120} height={height} viewBox="0 0 40 120" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M16 10h8v26c0 6 10 10 10 20v58a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V56c0-10 10-14 10-20z" fill={glass.body} />
      <Path d="M16 10h3v26c0 6-6 10-6 20v58a4 4 0 0 1-3-1V56c0-10 6-14 6-20z" fill="#FFFFFF" opacity={0.18} />
      <Rect x={15.5} y={2} width={9} height={12} rx={2} fill={glass.capsule} />
      <Rect x={9} y={68} width={22} height={26} rx={2} fill="#F7F1E6" />
      <Rect x={12} y={74} width={16} height={2} fill="#B8A88F" />
      <Rect x={12} y={80} width={11} height={2} fill="#B8A88F" />
    </Svg>
  );
}

const STAGE_TONES: Record<WineStage, { light: [string, string]; dark: [string, string] }> = {
  wait: { light: ["#E3E9F0", "#3F5468"], dark: ["#2A3440", "#B9CADB"] },
  ready: { light: ["#DFEEE4", "#2A6340"], dark: ["#1F3327", "#A6D8B6"] },
  peak: { light: ["#F3E2E6", "#7A2335"], dark: ["#3A1F26", "#F0B5C2"] },
  drinkSoon: { light: ["#FBEBD8", "#83440E"], dark: ["#3A2A16", "#F4C08A"] },
  past: { light: ["#F6DEDA", "#8A2A1C"], dark: ["#3D1F1A", "#F2ADA2"] },
  unknown: { light: ["#ECECEF", "#4A4A4F"], dark: ["#2C2C2E", "#C7C7CC"] },
};

export function useStageTone(stage: WineStage) {
  const { isDark } = useAppTheme();
  const [background, foreground] = STAGE_TONES[stage][isDark ? "dark" : "light"];
  return { background, foreground };
}

/** Colour used for a stage in bars and dots (same in both themes, never the only signal). */
export const STAGE_BAR: Record<WineStage, string> = {
  wait: "#9DB0C4",
  ready: "#5E9C72",
  peak: "#8A2C3F",
  drinkSoon: "#D08A2E",
  past: "#B4493A",
  unknown: "#B8B8BE",
};

export function StageBadge({ stage }: { stage: WineStage }) {
  const { t } = useTranslation();
  const { background, foreground } = useStageTone(stage);
  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      <AppText variant="caption" style={[styles.badgeText, { color: foreground }]}>{t(`cellar.stage_${stage}`)}</AppText>
    </View>
  );
}

export function useWineSubtitle() {
  const { t } = useTranslation();
  return (wine: Wine) =>
    [t(`cellar.color_${wine.color}`), wine.appellation && wine.appellation !== wine.name ? wine.appellation : wine.region, wine.producer]
      .filter(Boolean)
      .join(" · ");
}

/** One wine in a list: bottle, name, stage and count. */
export function WineRow({ wine, onPress, last }: { wine: Wine; onPress: () => void; last?: boolean }) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const subtitle = useWineSubtitle();
  const stage = wineStage(wine);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${wineTitle(wine)}, ${t("cellar.bottles", { count: wine.quantity })}, ${t(`cellar.stage_${stage}`)}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
        { backgroundColor: pressed ? colors.chip : "transparent" },
      ]}
    >
      <View style={[styles.swatch, { backgroundColor: wineSwatches[wine.color] }]} />
      <View style={styles.rowCopy}>
        <AppText variant="label" numberOfLines={2}>{wineTitle(wine)}</AppText>
        <AppText muted variant="caption" numberOfLines={1}>{subtitle(wine)}</AppText>
        <StageBadge stage={stage} />
      </View>
      <AppText variant="label" style={styles.count}>×{wine.quantity}</AppText>
      <ChevronRight size={18} color={colors.textMuted} />
    </Pressable>
  );
}

/** Cellaring window as a bar with today's mark. */
export function WindowBar({ wine, currentYear = new Date().getFullYear() }: { wine: Wine; currentYear?: number }) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const window = wine.window;
  if (!window?.from && !window?.until) return null;
  const start = Math.min(window.from ?? currentYear, wine.vintage ?? window.from ?? currentYear, currentYear);
  const end = Math.max(window.until ?? currentYear, currentYear) + 1;
  const span = Math.max(1, end - start);
  const position = (year: number) => `${Math.min(100, Math.max(0, ((year - start) / span) * 100))}%` as const;
  const peakFrom = window.peakFrom ?? window.from ?? start;
  const peakUntil = (window.peakUntil ?? window.until ?? end) + 1;
  return (
    <View
      style={styles.window}
      accessible
      accessibilityLabel={t("cellar.windowLabel", { from: window.from ?? "?", until: window.until ?? "?", peakFrom: window.peakFrom ?? "?", peakUntil: window.peakUntil ?? "?" })}
    >
      <View style={[styles.windowTrack, { backgroundColor: colors.border }]}>
        <View style={[styles.windowOpen, { left: position(window.from ?? start), right: `${100 - parseFloat(position((window.until ?? end) + 1))}%`, backgroundColor: STAGE_BAR.ready, opacity: 0.45 }]} />
        <View style={[styles.windowOpen, { left: position(peakFrom), right: `${100 - parseFloat(position(peakUntil))}%`, backgroundColor: STAGE_BAR.peak }]} />
        <View style={[styles.today, { left: position(currentYear + 0.5), backgroundColor: colors.text }]} />
      </View>
      <View style={styles.windowLegend}>
        <AppText muted variant="caption">{start}</AppText>
        <AppText muted variant="caption">{t("cellar.peakYears", { from: window.peakFrom ?? "?", until: window.peakUntil ?? "?" })}</AppText>
        <AppText muted variant="caption">{end - 1}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: "flex-start", borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2, marginTop: 2 },
  badgeText: { fontWeight: "700", fontSize: 12, lineHeight: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, minHeight: 64 },
  swatch: { width: 10, height: 36, borderRadius: 5 },
  rowCopy: { flex: 1, minWidth: 0, gap: 2 },
  count: { fontVariant: ["tabular-nums"] },
  window: { gap: 6 },
  windowTrack: { height: 10, borderRadius: 5, overflow: "hidden" },
  windowOpen: { position: "absolute", top: 0, bottom: 0, borderRadius: 5 },
  today: { position: "absolute", top: -2, bottom: -2, width: 3, marginLeft: -1.5, borderRadius: 2 },
  windowLegend: { flexDirection: "row", justifyContent: "space-between", gap: spacing.xs },
});

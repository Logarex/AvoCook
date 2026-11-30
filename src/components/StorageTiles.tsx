import { Check } from "lucide-react-native";
import React from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";
import type { StockItem } from "../features/kitchen/kitchen";
import { radius, spacing } from "../theme/colors";
import { useAppTheme } from "../theme/ThemeProvider";
import { AppText } from "./AppText";

type Place = StockItem["location"];

const TONES: Record<Place, { light: string; dark: string; body: string; line: string }> = {
  fridge: { light: "#DCEBF2", dark: "#1B2A31", body: "#F7FBFD", line: "#7FA7B8" },
  cupboard: { light: "#F1E4D2", dark: "#2E241A", body: "#C99A66", line: "#8A6239" },
  freezer: { light: "#E2E8F6", dark: "#1D2333", body: "#F4F7FF", line: "#7C8FC2" },
};

/** A small drawn appliance, so each place reads at a glance. */
export function PlaceDrawing({ place, size = 46 }: { place: Place; size?: number }) {
  const tone = TONES[place];
  if (place === "fridge") {
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Rect x={12} y={4} width={24} height={40} rx={5} fill={tone.body} stroke={tone.line} strokeWidth={2} />
        <Line x1={12} y1={18} x2={36} y2={18} stroke={tone.line} strokeWidth={2} />
        <Line x1={16} y1={9} x2={16} y2={14} stroke={tone.line} strokeWidth={2.5} strokeLinecap="round" />
        <Line x1={16} y1={22} x2={16} y2={30} stroke={tone.line} strokeWidth={2.5} strokeLinecap="round" />
        <Rect x={14} y={44} width={4} height={2} rx={1} fill={tone.line} />
        <Rect x={30} y={44} width={4} height={2} rx={1} fill={tone.line} />
      </Svg>
    );
  }
  if (place === "cupboard") {
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Rect x={6} y={8} width={36} height={32} rx={4} fill={tone.body} stroke={tone.line} strokeWidth={2} />
        <Line x1={24} y1={8} x2={24} y2={40} stroke={tone.line} strokeWidth={2} />
        <Circle cx={20} cy={24} r={1.8} fill={tone.line} />
        <Circle cx={28} cy={24} r={1.8} fill={tone.line} />
        <Rect x={9} y={40} width={4} height={4} rx={1} fill={tone.line} />
        <Rect x={35} y={40} width={4} height={4} rx={1} fill={tone.line} />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rect x={8} y={6} width={32} height={36} rx={5} fill={tone.body} stroke={tone.line} strokeWidth={2} />
      <Line x1={8} y1={18} x2={40} y2={18} stroke={tone.line} strokeWidth={2} />
      <Line x1={8} y1={30} x2={40} y2={30} stroke={tone.line} strokeWidth={2} />
      <Line x1={20} y1={12} x2={28} y2={12} stroke={tone.line} strokeWidth={2.5} strokeLinecap="round" />
      <Path d="M24 21v6M21.4 22.5l5.2 3M21.4 25.5l5.2-3" stroke={tone.line} strokeWidth={1.6} strokeLinecap="round" />
      <Line x1={20} y1={36} x2={28} y2={36} stroke={tone.line} strokeWidth={2.5} strokeLinecap="round" />
    </Svg>
  );
}

/**
 * Fridge, cupboard and freezer as three tiles: how much is in each, what needs
 * using soon, and a tap to show only that place (tap again for everything).
 */
export function StorageTiles({
  counts,
  soon,
  selected,
  onSelect,
}: {
  counts: Record<Place, number>;
  soon: Record<Place, number>;
  selected: Place | "all";
  onSelect: (place: Place | "all") => void;
}) {
  const { t } = useTranslation();
  const { colors, isDark } = useAppTheme();
  return (
    <View style={styles.row}>
      {(["fridge", "cupboard", "freezer"] as const).map((place) => {
        const active = selected === place;
        const label = t(`kitchen.${place}`);
        return (
          <Pressable
            key={place}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={[label, t("storesSettings.items", { count: counts[place] }), soon[place] ? t("storesSettings.soonCount", { count: soon[place] }) : ""].filter(Boolean).join(", ")}
            onPress={() => onSelect(active ? "all" : place)}
            style={({ pressed }) => [
              styles.tile,
              {
                backgroundColor: isDark ? TONES[place].dark : TONES[place].light,
                borderColor: active ? colors.primary : "transparent",
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            {active ? (
              <View style={[styles.check, { backgroundColor: colors.primary }]}>
                <Check size={12} color={colors.textInverted} strokeWidth={3} />
              </View>
            ) : null}
            <PlaceDrawing place={place} />
            <AppText variant="label" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.label}>{label}</AppText>
            <View style={styles.meta}>
              <AppText variant="caption" style={[styles.count, { color: colors.text }]}>{counts[place]}</AppText>
              {soon[place] ? (
                <View style={[styles.soon, { backgroundColor: colors.warning }]}>
                  <AppText variant="caption" style={styles.soonText}>{soon[place]}</AppText>
                </View>
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.sm },
  tile: { flex: 1, minWidth: 0, alignItems: "center", gap: 4, paddingVertical: spacing.sm, paddingHorizontal: spacing.xs, borderRadius: radius.md, borderWidth: 2 },
  check: { position: "absolute", top: 8, right: 8, width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  label: { textAlign: "center" },
  meta: { flexDirection: "row", alignItems: "center", gap: 6 },
  count: { fontWeight: "700", fontVariant: ["tabular-nums"] },
  soon: { minWidth: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center", paddingHorizontal: 5 },
  soonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 12, lineHeight: 16 },
});

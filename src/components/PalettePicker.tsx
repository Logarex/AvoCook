import { Check } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import { PALETTES, paletteColors } from "../theme/colors";
import { useAppTheme } from "../theme/ThemeProvider";
import { AppText } from "./AppText";

/** The accent colour of the whole app. */
export function PalettePicker() {
  const { t } = useTranslation();
  const { palette, setPalette, isDark, colors } = useAppTheme();
  return (
    <View style={styles.wrap}>
      <AppText variant="label">{t("appearance.palette")}</AppText>
      <View style={styles.row} accessibilityRole="radiogroup">
        {PALETTES.map((id) => {
          const selected = id === palette;
          const swatch = paletteColors[id][isDark ? "dark" : "light"].primary;
          return (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={t(`appearance.palette_${id}`)}
              onPress={() => void setPalette(id)}
              style={({ pressed }) => [styles.option, { opacity: pressed ? 0.7 : 1 }]}
            >
              <View style={[styles.ring, { borderColor: selected ? swatch : "transparent" }]}>
                <View style={[styles.swatch, { backgroundColor: swatch }]}>
                  {selected ? <Check size={20} color={isDark ? "#101412" : "#FFFFFF"} strokeWidth={3} /> : null}
                </View>
              </View>
              <AppText variant="caption" numberOfLines={1} style={{ color: selected ? colors.text : colors.textMuted }}>
                {t(`appearance.palette_${id}`)}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.preview} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={[styles.previewButton, { backgroundColor: colors.primary }]}>
          <AppText variant="label" style={{ color: colors.textInverted }}>{t("kitchen.cooking")}</AppText>
        </View>
        <View style={[styles.previewChip, { backgroundColor: colors.chip }]}>
          <AppText variant="caption" style={{ color: colors.primaryStrong, fontWeight: "600" }}>{t("cellar.stage_peak")}</AppText>
        </View>
        <AppText muted variant="caption">{t("appearance.preview")}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 4 },
  option: { alignItems: "center", gap: 6, flex: 1, minWidth: 0 },
  ring: { borderWidth: 2, borderRadius: 30, padding: 3 },
  preview: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  previewButton: { minHeight: 40, paddingHorizontal: 18, borderRadius: 20, justifyContent: "center" },
  previewChip: { minHeight: 30, paddingHorizontal: 12, borderRadius: 15, justifyContent: "center" },
  swatch: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
});

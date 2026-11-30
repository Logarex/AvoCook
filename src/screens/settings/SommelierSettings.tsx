import { Eye } from "lucide-react-native";
import React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Platform, StyleSheet, Switch, View } from "react-native";
import { AppText } from "../../components/AppText";
import { GlassPanel } from "../../components/GlassPanel";
import { PrimaryButton } from "../../components/PrimaryButton";
import { buildSommelierPrompt, type SommelierContextOptions } from "../../features/cellar/sommelier";
import { useCellar, useSommelierContext } from "../../features/cellar/useCellar";
import { spacing } from "../../theme/colors";
import { useAppTheme } from "../../theme/ThemeProvider";

/** Settings › AI assistant: what the sommelier may read, and the exact text it would send. */
export function SommelierSettings() {
  const { t, i18n } = useTranslation();
  const { colors } = useAppTheme();
  const cellar = useCellar();
  const [options, setOptions] = useSommelierContext();

  const row = (key: keyof SommelierContextOptions, label: string, help: string) => (
    <View style={styles.row}>
      <View style={styles.copy}>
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

  const preview = () => {
    const { prompt } = buildSommelierPrompt({ question: t("cellar.sampleQuestion"), wines: cellar.wines, options, locale: i18n.language });
    Alert.alert(t("cellar.contextPreview"), prompt.length > 3000 ? `${prompt.slice(0, 3000)}…` : prompt);
  };

  return (
    <>
      <AppText muted variant="caption" style={styles.heading}>{t("cellar.contextTitle").toLocaleUpperCase()}</AppText>
      <GlassPanel style={styles.panel}>
        <AppText muted variant="caption">{t("cellar.contextAlways")}</AppText>
        {row("meals", t("cellar.contextMeals"), t("cellar.contextMealsHelp"))}
        {row("notes", t("cellar.contextNotes"), t("cellar.contextNotesHelp"))}
        {row("prices", t("cellar.contextPrices"), t("cellar.contextPricesHelp"))}
        <PrimaryButton compact variant="ghost" icon={Eye} label={t("cellar.contextPreview")} onPress={preview} />
      </GlassPanel>
    </>
  );
}

const styles = StyleSheet.create({
  heading: { fontWeight: "700", letterSpacing: 0.6, marginTop: spacing.sm },
  panel: { padding: spacing.md, gap: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  copy: { flex: 1, minWidth: 0, gap: 2 },
});

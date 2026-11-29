import { ExternalLink } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Linking, StyleSheet, View } from "react-native";
import type { LlmProviderId } from "../features/import/photoRecipeImport";
import { spacing } from "../theme/colors";
import { useAppTheme } from "../theme/ThemeProvider";
import { AppText } from "./AppText";
import { DisclosureSection } from "./DisclosureSection";
import { PrimaryButton } from "./PrimaryButton";

/** Providers with a free plan, and the page where their key is created. */
export const FREE_AI_PROVIDERS: { id: LlmProviderId; name: string; keyUrl: string }[] = [
  { id: "gemini", name: "Google Gemini", keyUrl: "https://aistudio.google.com/apikey" },
  { id: "mistral", name: "Mistral", keyUrl: "https://console.mistral.ai/api-keys" },
  { id: "groq", name: "Groq", keyUrl: "https://console.groq.com/keys" },
];

export const AI_GUIDE_URL = "https://github.com/Logarex/AvoCook/blob/main/docs/AI_GUIDE.md";

/** Step-by-step help to add a free AI key, with what each choice means for privacy. */
export function AiFreeGuide({ onChooseProvider, expanded = false }: { onChooseProvider: (id: LlmProviderId) => void; expanded?: boolean }) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  return (
    <DisclosureSection title={t("aiGuide.title")} initiallyExpanded={expanded}>
      <View style={styles.wrap}>
        <AppText muted>{t("aiGuide.intro")}</AppText>
        {[1, 2, 3, 4].map((step) => (
          <View key={step} style={styles.step}>
            <View style={[styles.number, { backgroundColor: colors.chip }]}>
              <AppText variant="label" style={{ color: colors.primaryStrong }}>{step}</AppText>
            </View>
            <AppText style={styles.grow}>{t(`aiGuide.step${step}`)}</AppText>
          </View>
        ))}
        {FREE_AI_PROVIDERS.map((provider) => (
          <View key={provider.id} style={[styles.provider, { borderColor: colors.border }]}>
            <AppText variant="label">{provider.name}</AppText>
            <AppText muted variant="caption">{t(`aiGuide.provider_${provider.id}`)}</AppText>
            <View style={styles.buttons}>
              <PrimaryButton compact variant="secondary" icon={ExternalLink} label={t("aiGuide.createKey")} onPress={() => void Linking.openURL(provider.keyUrl)} />
              <PrimaryButton compact variant="ghost" label={t("aiGuide.useProvider")} onPress={() => onChooseProvider(provider.id)} />
            </View>
          </View>
        ))}
        <AppText variant="caption" style={{ color: colors.warning }}>{t("aiGuide.privacy")}</AppText>
        <AppText muted variant="caption">{t("aiGuide.context")}</AppText>
        <PrimaryButton compact variant="link" label={t("aiGuide.fullGuide")} onPress={() => void Linking.openURL(AI_GUIDE_URL)} />
      </View>
    </DisclosureSection>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  step: { flexDirection: "row", gap: spacing.sm, alignItems: "flex-start" },
  number: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  grow: { flex: 1, minWidth: 0 },
  provider: { gap: 4, padding: spacing.sm, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
  buttons: { flexDirection: "row", gap: spacing.xs, flexWrap: "wrap" },
});

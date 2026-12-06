import { Check, ExternalLink } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import type { LlmProviderId } from "../features/import/photoRecipeImport";
import { radius, spacing } from "../theme/colors";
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
export function AiFreeGuide({
  onChooseProvider,
  selected,
  expanded = false,
}: {
  onChooseProvider: (id: LlmProviderId) => void;
  selected?: LlmProviderId;
  expanded?: boolean;
}) {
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
        {FREE_AI_PROVIDERS.map((provider) => {
          const active = provider.id === selected;
          return (
            <Pressable
              key={provider.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              accessibilityLabel={`${provider.name}, ${t(`aiGuide.provider_${provider.id}`)}`}
              accessibilityHint={t("aiGuide.useProvider")}
              onPress={() => onChooseProvider(provider.id)}
              style={({ pressed }) => [
                styles.provider,
                {
                  borderColor: active ? colors.primary : colors.border,
                  borderWidth: active ? 2 : StyleSheet.hairlineWidth,
                  backgroundColor: active ? colors.chip : pressed ? colors.chip : "transparent",
                },
              ]}
            >
              <View style={[styles.radio, { borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primary : "transparent" }]}>
                {active ? <Check size={14} color={colors.textInverted} strokeWidth={3} /> : null}
              </View>
              <View style={styles.grow}>
                <AppText variant="label">{provider.name}</AppText>
                <AppText muted variant="caption">{t(`aiGuide.provider_${provider.id}`)}</AppText>
              </View>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`${t("aiGuide.createKey")}, ${provider.name}`}
                hitSlop={8}
                onPress={() => void Linking.openURL(provider.keyUrl)}
                style={({ pressed }) => [styles.keyLink, { backgroundColor: colors.backgroundElevated, opacity: pressed ? 0.6 : 1 }]}
              >
                <AppText variant="caption" style={[styles.keyText, { color: colors.primaryStrong }]} numberOfLines={1}>{t("aiGuide.createKey")}</AppText>
                <ExternalLink size={13} color={colors.primaryStrong} />
              </Pressable>
            </Pressable>
          );
        })}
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
  provider: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.sm, borderRadius: radius.sm, minHeight: 64 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  keyLink: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, flexShrink: 0 },
  keyText: { fontWeight: "600" },
});

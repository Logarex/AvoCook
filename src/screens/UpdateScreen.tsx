import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ArrowRight, CalendarDays, Cloud, NotebookPen, RefreshCw, ShieldCheck, ShoppingCart, Star } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppLogo } from "../components/AppLogo";
import { AppText } from "../components/AppText";
import { GlassPanel } from "../components/GlassPanel";
import { PrimaryButton } from "../components/PrimaryButton";
import { useICloudSync } from "../features/icloud/ICloudSyncProvider";
import { useOnboarding } from "../features/onboarding/useOnboarding";
import { RELEASE_NOTE_KEYS } from "../features/updates/releaseNotes";
import type { RootStackParamList } from "../navigation/types";
import { spacing } from "../theme/colors";
import { useAppTheme } from "../theme/ThemeProvider";
import { APP_VERSION } from "../version";

const featureIcons = { offlineRecovery: NotebookPen, slowSync: Cloud, cookbookSync: RefreshCw, recipeEditor: NotebookPen, security: ShieldCheck, home: Star, shopping: ShoppingCart, mealPlan: CalendarDays, icloud: Cloud };

type Props = NativeStackScreenProps<RootStackParamList, "Update">;

export function UpdateScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { markUpdateSeen } = useOnboarding();
  const iCloud = useICloudSync();
  const notes = iCloud?.available ? [...RELEASE_NOTE_KEYS, "icloud" as const] : RELEASE_NOTE_KEYS;

  const backgroundColor = colors.background;

  async function handleContinue() {
    await markUpdateSeen();
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.replace("Recipes");
  }

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor,
          paddingTop: Math.max(insets.top, spacing.lg),
          paddingBottom: Math.max(insets.bottom, spacing.lg),
        },
      ]}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
        overScrollMode="never"
      >
        <View style={styles.hero}>
          <AppLogo style={styles.logo} />
          <AppText variant="title" style={styles.center}>
            {t("update.title")}
          </AppText>
          <AppText muted style={styles.center}>
            {t("update.subtitle", { version: APP_VERSION })}
          </AppText>
        </View>

        <View style={styles.featuresColumn}>
          {notes.map((key) => {
            const Icon = featureIcons[key];
            const title = key === "icloud" ? t("icloud.title") : t(`update.${key}Title`);
            const body = key === "icloud" ? t("icloud.help") : t(`update.${key}Body`);
            return (
              <GlassPanel key={key} style={styles.featureCardHorizontal}>
                <View
                  style={[
                    styles.featureIconCircle,
                    { backgroundColor: colors.chip },
                  ]}
                >
                  <Icon color={colors.primary} size={22} />
                </View>
                <View style={styles.featureText}>
                  <AppText variant="label">{title}</AppText>
                  <AppText muted>{body}</AppText>
                </View>
              </GlassPanel>
            );
          })}
        </View>
      </ScrollView>

      <View style={[styles.pageActions, { paddingHorizontal: spacing.xl }]}>
        <PrimaryButton
          icon={ArrowRight}
          label={t("update.continue")}
          onPress={() => void handleContinue()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 760,
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  hero: {
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  logo: {
    height: 64,
    width: 64,
    marginBottom: spacing.xxs,
  },
  center: {
    textAlign: "center",
  },
  featuresColumn: {
    flexDirection: "column",
    gap: spacing.sm,
  },
  featureCardHorizontal: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  featureIconCircle: {
    flexShrink: 0,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  featureText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  pageActions: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 760,
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});

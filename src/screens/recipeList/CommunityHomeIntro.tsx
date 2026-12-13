import { Image } from "expo-image";
import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import { AppSheet } from "../../components/AppSheet";
import { AppText } from "../../components/AppText";
import { PrimaryButton } from "../../components/PrimaryButton";
import { usePreferences } from "../../features/preferences/PreferencesProvider";
import { radius, spacing } from "../../theme/colors";
import { useAppTheme } from "../../theme/ThemeProvider";
import pasta from "../../../assets/community-intro/pasta.jpg";
import ratatouille from "../../../assets/community-intro/ratatouille.jpg";

/** Local illustrations only: the community feed is not contacted before opting in. */
export function CommunityHomeIntro() {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const { setCommunityHomeSuggestions } = usePreferences();
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  async function choose(enabled: boolean) {
    if (pending.current) return;
    pending.current = true; setBusy(true); setFailed(false);
    try { await setCommunityHomeSuggestions(enabled); }
    catch { setFailed(true); }
    finally { pending.current = false; setBusy(false); }
  }
  async function dismiss() {
    if (pending.current) return;
    await choose(false);
    // A storage failure must not trap the user in an optional introduction.
    setDismissed(true);
  }
  if (dismissed) return null;
  return (
    <AppSheet visible title={t("communityHome.title")} onClose={() => { void dismiss(); }} busy={busy}>
      <View style={styles.content}>
        <View style={styles.preview} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Image source={ratatouille} style={styles.photo} contentFit="cover" />
          <Image source={pasta} style={styles.photo} contentFit="cover" />
        </View>
        <AppText>{t("communityHome.body")}</AppText>
        <AppText variant="label">{t("communityHome.question")}</AppText>
        <PrimaryButton label={t("communityHome.accept")} variant="secondary" numberOfLines={0} disabled={busy} onPress={() => { void choose(true); }} />
        <PrimaryButton label={t("communityHome.decline")} variant="secondary" numberOfLines={0} disabled={busy} onPress={() => { void choose(false); }} />
        {failed ? <AppText accessibilityRole="alert" style={{ color: colors.danger }}>{t("communityHome.saveFailed")}</AppText> : null}
        <AppText muted variant="caption">{t("communityHome.changeLater")}</AppText>
        <AppText muted variant="caption">{t("communityHome.once")}</AppText>
      </View>
    </AppSheet>
  );
}
const styles = StyleSheet.create({
  content: { gap: spacing.sm }, preview: { flexDirection: "row", gap: spacing.sm },
  photo: { flex: 1, height: 112, borderRadius: radius.md },
});

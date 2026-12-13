import { useState } from "react";
import { Switch, View } from "react-native";
import { useTranslation } from "react-i18next";
import { AppText } from "../../components/AppText";
import { PrimaryButton } from "../../components/PrimaryButton";
import { usePreferences } from "../../features/preferences/PreferencesProvider";
import { useAppTheme } from "../../theme/ThemeProvider";

export function CommunityHomeSettings({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const { communityHomeSuggestions, setCommunityHomeSuggestions, hydrated } = usePreferences();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function change(value: boolean) {
    if (busy) return;
    setBusy(true); setFailed(false);
    try { await setCommunityHomeSuggestions(value); }
    catch { setFailed(true); }
    finally { setBusy(false); }
  }
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="label">{t("communityHome.setting")}</AppText>
          <AppText muted variant="caption">{t("communityHome.settingHelp")}</AppText>
        </View>
        <Switch accessibilityLabel={t("communityHome.setting")} value={communityHomeSuggestions === true}
          disabled={busy || !hydrated} onValueChange={(value) => { void change(value); }} />
      </View>
      {failed ? <AppText accessibilityRole="alert" style={{ color: colors.danger }}>{t("communityHome.saveFailed")}</AppText> : null}
      <PrimaryButton variant="ghost" label={t("communityHome.open")} onPress={onOpen} />
    </View>
  );
}

import { Alert, Switch, View } from "react-native";
import { useTranslation } from "react-i18next";
import { AppText } from "../components/AppText";
import { GlassPanel } from "../components/GlassPanel";
import { PrimaryButton } from "../components/PrimaryButton";
import { useICloudSync } from "../features/icloud/ICloudSyncProvider";

export function ICloudSyncSettings() {
  const { t, i18n } = useTranslation();
  const sync = useICloudSync();
  if (!sync?.available) return null;

  const status = sync.lastSync && sync.status === "synced"
    ? t("icloud.lastSync", { date: new Date(sync.lastSync).toLocaleString(i18n.language) })
    : t(`icloud.${sync.status}`);

  return (
    <GlassPanel style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <AppText variant="label" style={{ flex: 1 }}>{t("icloud.title")}</AppText>
        <Switch
          accessibilityLabel={t("icloud.title")}
          disabled={sync.busy || (!sync.canUse && !sync.enabled)}
          value={sync.enabled}
          onValueChange={(enabled) => {
            if (!enabled) {
              void sync.toggle();
              return;
            }
            Alert.alert(t("icloud.title"), t("icloud.confirm"), [
              { text: t("common.cancel"), style: "cancel" },
              { text: t("icloud.enable"), onPress: () => void sync.toggle() },
            ]);
          }}
        />
      </View>
      <AppText muted variant="caption">{t("icloud.help")}</AppText>
      {!sync.canUse && !sync.enabled ? <AppText muted variant="caption">{t("icloud.paused")}</AppText> : null}
      {(sync.enabled || sync.status !== "idle") ? (
        <AppText muted accessibilityLiveRegion="polite" variant="caption">{status}</AppText>
      ) : null}
      {sync.enabled && sync.canUse ? (
        <PrimaryButton
          disabled={sync.busy}
          label={t("kitchen.syncNow")}
          onPress={() => void sync.syncNow()}
          variant="secondary"
        />
      ) : null}
    </GlassPanel>
  );
}

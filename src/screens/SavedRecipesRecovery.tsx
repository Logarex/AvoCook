import { ArchiveRestore } from "lucide-react-native";
import { useRef, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { useTranslation } from "react-i18next";
import { AppSheet, useSheetActions } from "../components/AppSheet";
import { AppText } from "../components/AppText";
import { GlassPanel } from "../components/GlassPanel";
import { PrimaryButton } from "../components/PrimaryButton";
import {
  listSavedNextcloudLibraries,
  recoverSavedNextcloudLibrary,
  type SavedNextcloudLibrary,
} from "../features/recipes/recipeRepository";
import { spacing } from "../theme/colors";
import { useAppTheme } from "../theme/ThemeProvider";

export function SavedRecipesRecovery({ disabled, onBusyChange, onRecovered }: {
  disabled: boolean;
  onBusyChange: (busy: boolean) => void;
  onRecovered: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [libraries, setLibraries] = useState<SavedNextcloudLibrary[]>([]);
  const [error, setError] = useState(false);
  const active = useRef(false);
  const sheet = useSheetActions(() => setVisible(false));

  function setWorking(value: boolean) {
    active.current = value;
    setBusy(value);
    onBusyChange(value);
  }

  async function open() {
    if (active.current || disabled) return;
    setWorking(true);
    setError(false);
    setLibraries([]);
    setVisible(true);
    try { setLibraries(await listSavedNextcloudLibraries()); }
    catch { setError(true); }
    finally { setWorking(false); }
  }

  async function recover(accountKey: string) {
    if (active.current || disabled) return;
    setWorking(true);
    setError(false);
    try {
      await recoverSavedNextcloudLibrary(accountKey);
      sheet.dismissThen(() => {
        // Navigation waits for sheet dismissal on iOS.
        void onRecovered().catch(() => setError(true)).finally(() => setWorking(false));
      });
    } catch { setError(true); setWorking(false); }
  }

  return (
    <>
      <PrimaryButton
        icon={ArchiveRestore}
        label={t("recipeRecovery.open")}
        disabled={disabled || busy}
        onPress={() => void open()}
        variant="ghost"
      />
      {!visible && error ? <AppText accessibilityRole="alert">{t("recipeRecovery.failed")}</AppText> : null}
      <AppSheet visible={visible} title={t("recipeRecovery.title")} onClose={() => setVisible(false)}
        onDismiss={sheet.afterDismiss} busy={busy}>
        <View style={{ gap: spacing.md }}>
          <AppText muted>{t("recipeRecovery.help")}</AppText>
          {busy ? <ActivityIndicator color={colors.primary} /> : null}
          {error ? <AppText accessibilityRole="alert" style={{ color: colors.danger }}>{t("recipeRecovery.failed")}</AppText> : null}
          {!busy && !error && !libraries.length ? <AppText>{t("recipeRecovery.empty")}</AppText> : null}
          {libraries.map((library) => (
            <GlassPanel key={library.accountKey} style={{ gap: spacing.sm }}>
              <AppText variant="label">{library.username}</AppText>
              <AppText muted>{library.serverUrl}</AppText>
              <AppText>{t("recipeRecovery.count", { count: library.recipeCount })}</AppText>
              <PrimaryButton label={t("recipeRecovery.copy")} disabled={disabled || busy}
                onPress={() => void recover(library.accountKey)} />
            </GlassPanel>
          ))}
        </View>
      </AppSheet>
    </>
  );
}

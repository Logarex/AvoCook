import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Platform, StyleSheet, Switch, View } from "react-native";
import { AppText } from "../../components/AppText";
import { GlassPanel } from "../../components/GlassPanel";
import { useCellar } from "../../features/cellar/useCellar";
import { useStockReminders } from "../../features/kitchen/useStockReminders";
import { useAuth } from "../../features/auth/AuthProvider";
import { useKitchen } from "../../features/kitchen/KitchenProvider";
import { PantryError } from "../../features/pantry/pantryClient";
import { setCellarInPantry, usePantryInventoryState } from "../../features/pantry/usePantryInventory";
import { spacing } from "../../theme/colors";
import { useAppTheme } from "../../theme/ThemeProvider";
import { InventorySyncBar } from "../InventorySyncBar";
import { InventorySyncSheet } from "../InventorySyncSheet";

function SettingSwitch({ label, help, value, disabled, onChange }: { label: string; help: string; value: boolean; disabled?: boolean; onChange: (value: boolean) => void }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        <AppText variant="label">{label}</AppText>
        <AppText muted variant="caption">{help}</AppText>
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: Platform.OS === "android" ? colors.chip : colors.primary }}
        thumbColor={Platform.OS === "android" ? (value ? colors.primary : colors.textMuted) : undefined}
      />
    </View>
  );
}

/** Settings › Stores and cellar: where the inventory lives, and the reminders. */
export function StoresSettings() {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const cellar = useCellar();
  const reminders = useStockReminders();
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const { credentials } = useAuth();
  const kitchen = useKitchen();
  const inventory = usePantryInventoryState();
  const [linking, setLinking] = useState(false);
  const shareCellar = (enabled: boolean) => {
    if (!credentials || linking) return;
    setLinking(true);
    void setCellarInPantry(kitchen.account, credentials, enabled, t("cellar.title"))
      .catch((error: unknown) =>
        Alert.alert(t("common.error"), t(error instanceof PantryError ? `pantry.errors.${error.code}` : "inventorySync.errors.generic")),
      )
      .finally(() => setLinking(false));
  };
  return (
    <>
      <AppText muted variant="caption" style={styles.heading}>{t("storesSettings.inventory").toLocaleUpperCase()}</AppText>
      <InventorySyncBar onPress={() => setInventoryOpen(true)} />
      <AppText muted variant="caption">{t("storesSettings.inventoryHelp")}</AppText>
      {inventory.config ? (
        <GlassPanel style={styles.panel}>
          <SettingSwitch
            label={t("storesSettings.cellarPantry")}
            help={inventory.config.cellar ? t("storesSettings.cellarPantryOn", { name: inventory.config.cellar.name }) : t("storesSettings.cellarPantryOff")}
            value={Boolean(inventory.config.cellar)}
            disabled={linking || !credentials}
            onChange={shareCellar}
          />
        </GlassPanel>
      ) : null}

      <AppText muted variant="caption" style={styles.heading}>{t("storesSettings.reminders").toLocaleUpperCase()}</AppText>
      <GlassPanel style={styles.panel}>
        <SettingSwitch
          label={t("kitchen.stockReminders")}
          help={t("storesSettings.foodRemindersHelp")}
          value={reminders.enabled}
          disabled={reminders.busy}
          onChange={() => reminders.toggle()}
        />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <SettingSwitch
          label={t("cellar.reminders")}
          help={t("cellar.remindersHelp")}
          value={cellar.remindersEnabled}
          disabled={!cellar.ready}
          onChange={(value) => void cellar.setRemindersEnabled(value).catch(() => Alert.alert(t("common.error"), t("cellar.actionError")))}
        />
      </GlassPanel>

      <InventorySyncSheet visible={inventoryOpen} onClose={() => setInventoryOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  heading: { fontWeight: "700", letterSpacing: 0.6, marginTop: spacing.sm },
  panel: { padding: spacing.md, gap: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  divider: { height: StyleSheet.hairlineWidth },
});

import { AlertCircle, ChevronRight, Cloud, RefreshCw, Smartphone, Users } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import { AppSheet } from "../components/AppSheet";
import { AppText } from "../components/AppText";
import { PrimaryButton } from "../components/PrimaryButton";
import { TextField } from "../components/TextField";
import { useAuth } from "../features/auth/AuthProvider";
import { useKitchen } from "../features/kitchen/KitchenProvider";
import { useRecipes } from "../features/recipes/RecipesProvider";
import { setKitchenSyncEnabled, syncKitchenNow, useKitchenSyncState } from "../features/kitchen/useKitchenSync";
import { connectSharedPlan, hasPreviousMealPlan, restorePreviousPlan, setMealPlanMode, syncMealPlanNow, useMealPlanState } from "../features/kitchen/useMealPlanSync";
import { useAppTheme } from "../theme/ThemeProvider";
import { spacing, radius } from "../theme/colors";

export function MealPlanSyncControls() {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const kitchen = useKitchen();
  const plan = useMealPlanState();
  const personal = useKitchenSyncState();
  const [open, setOpen] = useState(false);
  const state = plan.account === kitchen.account ? plan : null;
  const shared = state?.config?.mode === "shared" ? state.config : null;
  const mine = !state?.config || state.config.mode === "personal";
  const personalActive = mine && personal.account === kitchen.account && personal.enabled;
  const syncing = shared ? state?.syncing : personalActive && personal.syncing;
  const failed = shared ? state?.failed : personalActive && personal.failed;
  const last = shared ? state?.lastSync : personalActive && personal.lastSync;
  const Icon = failed ? AlertCircle : syncing ? RefreshCw : shared || personalActive ? Cloud : Smartphone;
  const title = shared ? shared.folder.split("/").at(-1) : t(personalActive ? "mealPlanSync.personal" : "mealPlanSync.local");
  const status = syncing ? "mealPlanSync.syncing" : failed ? "mealPlanSync.failed" : last ? "mealPlanSync.upToDate" : "mealPlanSync.waiting";
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={t("mealPlanSync.title")} onPress={() => setOpen(true)}
        style={[styles.bar, { backgroundColor: colors.backgroundElevated }]}>
        <Icon size={18} color={failed ? colors.danger : colors.primary} />
        <View style={styles.copy}>
          <AppText variant="caption" accessibilityLiveRegion="polite">{title}{shared || personalActive ? ` · ${t(status)}` : ""}</AppText>
          {shared && state?.completeAccess ? (
            <View style={styles.people}><Users size={14} color={colors.textMuted} /><AppText muted variant="caption">{t("shoppingList.participantCount", { count: state.people.length })}</AppText></View>
          ) : null}
        </View>
        <ChevronRight size={16} color={colors.textMuted} />
      </Pressable>
      {open ? <MealPlanSyncSheet onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function MealPlanSyncSheet({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const { getClient, credentials, isLocalMode } = useAuth();
  const kitchen = useKitchen();
  const { recipes } = useRecipes();
  const plan = useMealPlanState();
  const personal = useKitchenSyncState();
  const config = plan.account === kitchen.account ? plan.config : null;
  const [mode, setMode] = useState(config?.mode ?? (personal.account === kitchen.account && personal.enabled ? "personal" : "local"));
  const [folder, setFolder] = useState(config?.mode === "shared" ? config.folder : "AvoCook - Planning");
  const [create, setCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [canRestore, setCanRestore] = useState(false);
  useEffect(() => {
    let active = true;
    void hasPreviousMealPlan(kitchen.account).then((value) => { if (active) setCanRestore(value); }).catch(() => undefined);
    return () => { active = false; };
  }, [kitchen.account]);
  const connected = Boolean(credentials) && !isLocalMode && plan.account === kitchen.account && plan.loaded && kitchen.ready;
  async function perform(action: () => Promise<void>, close = false) {
    if (busy) return;
    setBusy(true); setError(false);
    try { await action(); if (close) onClose(); }
    catch { setError(true); }
    finally { setBusy(false); }
  }
  async function save() {
    if (mode === "shared") {
      const client = getClient();
      if (!client) throw new Error("Nextcloud required");
      if (config?.mode !== "shared" || config.folder !== folder.trim().replace(/^\/+|\/+$/g, ""))
        await connectSharedPlan(kitchen, client, folder, create, recipes);
    } else {
      // Temporarily mask meals before enabling the whole-account kitchen sync.
      if (mode === "personal") await setKitchenSyncEnabled(kitchen.account, true);
      await setMealPlanMode(kitchen.account, { mode });
    }
  }
  function manageAccess() {
    if (!credentials || config?.mode !== "shared") return;
    const url = new URL(`${credentials.serverUrl.replace(/\/$/, "")}/index.php/apps/files/`);
    url.searchParams.set("dir", `/${config.folder}`);
    void perform(async () => { await Linking.openURL(url.toString()); });
  }
  return (
    <AppSheet visible title={t("mealPlanSync.title")} onClose={onClose} busy={busy}>
      <View style={styles.body}>
        <AppText muted>{t("mealPlanSync.help")}</AppText>
        {(["local", "personal", "shared"] as const).map((value) => (
          <Pressable key={value} accessibilityRole="radio" accessibilityLabel={t(`mealPlanSync.${value}`)}
            accessibilityState={{ checked: mode === value, disabled: busy || (value !== "local" && !connected) }}
            disabled={busy || (value !== "local" && !connected)} onPress={() => setMode(value)}
            style={[styles.option, { backgroundColor: colors.backgroundElevated, borderColor: mode === value ? colors.primary : colors.border }]}>
            <View style={[styles.radio, { borderColor: mode === value ? colors.primary : colors.textMuted, backgroundColor: mode === value ? colors.primary : "transparent" }]} />
            <View style={styles.copy}><AppText variant="label">{t(`mealPlanSync.${value}`)}</AppText><AppText muted variant="caption">{t(`mealPlanSync.${value}Help`)}</AppText></View>
          </Pressable>
        ))}
        {!connected ? <AppText muted>{t("mealPlanSync.connect")}</AppText> : null}
        {mode === "personal" ? <AppText muted variant="caption">{t("mealPlanSync.personalDetails")}</AppText> : null}
        {mode === "shared" ? (
          <>
            <AppText variant="subtitle">{t("mealPlanSync.sharedTitle")}</AppText>
            <TextField label={t("mealPlanSync.folder")} value={folder} onChangeText={setFolder} editable={!busy} autoCapitalize="none" autoCorrect={false} />
            <AppText muted variant="caption">{t("mealPlanSync.folderHelp")}</AppText>
            {config?.mode !== "shared" || config.folder !== folder.trim() ? (
              <View style={styles.body}>
                <Pressable accessibilityRole="radio" accessibilityLabel={t("mealPlanSync.join")} accessibilityState={{ checked: !create }} disabled={busy} onPress={() => setCreate(false)} style={styles.choice}>
                  <AppText style={{ color: !create ? colors.primary : colors.text }}>{!create ? "● " : "○ "}{t("mealPlanSync.join")}</AppText>
                </Pressable>
                <Pressable accessibilityRole="radio" accessibilityLabel={t("mealPlanSync.create")} accessibilityState={{ checked: create }} disabled={busy} onPress={() => setCreate(true)} style={styles.choice}>
                  <AppText style={{ color: create ? colors.primary : colors.text }}>{create ? "● " : "○ "}{t("mealPlanSync.create")}</AppText>
                </Pressable>
                <AppText muted variant="caption">{t(create ? "mealPlanSync.createHelp" : "mealPlanSync.joinHelp")}</AppText>
              </View>
            ) : (
              <>
                <PrimaryButton label={t("mealPlanSync.manage")} variant="secondary" disabled={busy} onPress={manageAccess} />
                {plan.completeAccess ? plan.people.map((person) => (
                  <View key={person.id} style={styles.access}><AppText>{person.name}</AppText><AppText muted variant="caption">{t(person.owner ? "mealPlanSync.owner" : person.canEdit ? "mealPlanSync.editor" : "mealPlanSync.reader")}</AppText></View>
                )) : <AppText muted variant="caption">{t("mealPlanSync.accessUnknown")}</AppText>}
                {plan.readOnly ? <AppText>{t("mealPlanSync.readOnly")}</AppText> : null}
                <PrimaryButton label={t("kitchen.syncNow")} variant="secondary" disabled={busy || plan.syncing} onPress={syncMealPlanNow} />
              </>
            )}
            <AppText muted variant="caption">{t("mealPlanSync.privacy")}</AppText>
          </>
        ) : null}
        {error ? <AppText accessibilityRole="alert" style={{ color: colors.danger }}>{t("mealPlanSync.error")}</AppText> : null}
        <PrimaryButton label={t("common.save")} disabled={busy || !kitchen.ready || !plan.loaded || plan.account !== kitchen.account || (mode !== "local" && !connected)} onPress={() => { void perform(save, true); }} />
        {canRestore ? <PrimaryButton label={t("mealPlanSync.restore")} variant="ghost" disabled={busy} onPress={() => { void perform(() => restorePreviousPlan(kitchen), true); }} /> : null}
        {mode === "personal" && personal.enabled ? <PrimaryButton label={t("kitchen.syncNow")} variant="ghost" onPress={syncKitchenNow} /> : null}
      </View>
    </AppSheet>
  );
}

const styles = StyleSheet.create({
  bar: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.md },
  copy: { flex: 1, minWidth: 0, gap: 4 }, people: { flexDirection: "row", alignItems: "center", gap: 4 },
  body: { gap: spacing.sm }, option: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.sm, borderWidth: 1, borderRadius: radius.md },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2 },
  choice: { minHeight: 44, justifyContent: "center" }, access: { gap: 4, paddingVertical: spacing.xs },
});

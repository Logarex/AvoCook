import { parseWineNumber } from "./wineEditorNumbers";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RefreshCw } from "lucide-react-native";
import React, { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { AppText } from "../../components/AppText";
import { GlassPanel } from "../../components/GlassPanel";
import { PrimaryButton } from "../../components/PrimaryButton";
import { Screen } from "../../components/Screen";
import { ScreenHeader } from "../../components/ScreenHeader";
import { SegmentedControl } from "../../components/SegmentedControl";
import { TextField } from "../../components/TextField";
import { appellationById, searchAppellations, type Appellation } from "../../features/cellar/appellations";
import { estimateWindow } from "../../features/cellar/cellar";
import { WINE_COLORS, type DrinkingWindow, type Wine, type WineColor, type WineDraft } from "../../features/cellar/types";
import { useCellar } from "../../features/cellar/useCellar";
import { localDate } from "../../features/kitchen/kitchen";
import type { RootStackParamList } from "../../navigation/types";
import { radius, spacing } from "../../theme/colors";
import { useAppTheme } from "../../theme/ThemeProvider";

type Props = NativeStackScreenProps<RootStackParamList, "WineEditor">;

type Form = {
  name: string;
  producer: string;
  appellation: string;
  appellationId?: string;
  region: string;
  country: string;
  color: WineColor;
  vintage: string;
  quantity: string;
  size: string;
  location: string;
  price: string;
  value: string;
  grapes: string;
  from: string;
  peakFrom: string;
  peakUntil: string;
  until: string;
  notes: string;
  barcode?: string;
};

const asText = (value: number | undefined) => (value === undefined ? "" : String(value));
const number = parseWineNumber;
const year = (value: string) => {
  const parsed = number(value);
  return parsed !== undefined && Number.isInteger(parsed) && parsed >= 1800 && parsed <= 2200 ? parsed : undefined;
};

function toForm(source: Partial<Wine> & WineDraft): Form {
  return {
    name: source.name ?? "",
    producer: source.producer ?? "",
    appellation: source.appellation ?? "",
    appellationId: source.appellationId,
    region: source.region ?? "",
    country: source.country ?? "",
    color: source.color,
    vintage: asText(source.vintage),
    quantity: asText(source.quantity ?? 1),
    size: asText(source.size ?? 75),
    location: source.location ?? "",
    price: asText(source.purchasePrice),
    value: asText(source.value?.amount),
    grapes: source.grapes?.join(", ") ?? "",
    from: asText(source.window?.from),
    peakFrom: asText(source.window?.peakFrom),
    peakUntil: asText(source.window?.peakUntil),
    until: asText(source.window?.until),
    notes: source.notes ?? "",
    barcode: source.barcode,
  };
}

export function WineEditorScreen({ navigation, route }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const cellar = useCellar();
  const existing = route.params?.id ? cellar.wines.find((wine) => wine.id === route.params?.id) : undefined;
  const draft = route.params?.draft;
  const [form, setForm] = useState<Form>(() => toForm(existing ?? draft ?? { name: "", color: "red" }));
  const [windowSource, setWindowSource] = useState<DrinkingWindow["source"]>(existing?.window?.source ?? draft?.window?.source ?? "user");
  const [suggesting, setSuggesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveInFlight = useRef(false);
  const uncertain = new Set(draft?.uncertain ?? []);
  const suggestions = useMemo(() => (suggesting ? searchAppellations(form.appellation || form.name) : []), [suggesting, form.appellation, form.name]);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((current) => ({ ...current, [key]: value }));
  const check = (field: keyof Wine) => (uncertain.has(field) ? t("cellar.toCheck") : undefined);

  const recomputeWindow = (next: Form, appellation?: Appellation) => {
    const window = estimateWindow(next.color, year(next.vintage), appellation ?? appellationById(next.appellationId));
    if (!window) return next;
    setWindowSource("catalog");
    return { ...next, from: asText(window.from), peakFrom: asText(window.peakFrom), peakUntil: asText(window.peakUntil), until: asText(window.until) };
  };

  const pick = (appellation: Appellation) => {
    setSuggesting(false);
    setForm((current) => {
      const color = appellation.colors[current.color] ? current.color : (Object.keys(appellation.colors)[0] as WineColor);
      const next: Form = {
        ...current,
        appellation: appellation.name,
        appellationId: appellation.id,
        name: current.name || appellation.name,
        region: appellation.region,
        country: appellation.country,
        color,
        grapes: current.grapes || (appellation.grapes[color] ?? []).join(", "),
      };
      return recomputeWindow(next, appellation);
    });
  };

  const save = async () => {
    if (saveInFlight.current) return;
    const name = form.name.trim() || form.appellation.trim();
    if (!name) {
      Alert.alert(t("cellar.nameRequiredTitle"), t("cellar.nameRequired"));
      return;
    }
    const numericFields = [form.price, form.value, form.size, form.vintage, form.from, form.peakFrom, form.peakUntil, form.until, ...(!existing ? [form.quantity] : [])];
    const quantity = number(form.quantity);
    const size = number(form.size);
    const invalid = numericFields.some((value) => value.trim() && number(value) === undefined) ||
      [form.vintage, form.from, form.peakFrom, form.peakUntil, form.until].some((value) => value.trim() && year(value) === undefined) ||
      (!existing && (quantity === undefined || !Number.isInteger(quantity) || quantity < 1 || quantity > 100_000)) ||
      (form.size.trim() && (size === undefined || !Number.isInteger(size) || size <= 0 || size > 3000));
    if (invalid) {
      Alert.alert(t("common.error"), t("cellar.invalidNumbers"));
      return;
    }
    const window: DrinkingWindow | undefined =
      [form.from, form.peakFrom, form.peakUntil, form.until].some((value) => year(value) !== undefined)
        ? { from: year(form.from), peakFrom: year(form.peakFrom), peakUntil: year(form.peakUntil), until: year(form.until), source: windowSource }
        : undefined;
    const bounds = [window?.from, window?.peakFrom, window?.peakUntil, window?.until].filter((value): value is number => value !== undefined);
    if (bounds.some((value, index) => index > 0 && value < bounds[index - 1])) {
      Alert.alert(t("cellar.windowOrderTitle"), t("cellar.windowOrder"));
      return;
    }
    const price = number(form.price);
    const value = number(form.value);
    const fields: WineDraft = {
      name: name.slice(0, 200),
      color: form.color,
      ...(form.producer.trim() ? { producer: form.producer.trim().slice(0, 200) } : {}),
      ...(form.appellation.trim() ? { appellation: form.appellation.trim().slice(0, 200) } : {}),
      ...(form.appellationId && form.appellation.trim() ? { appellationId: form.appellationId } : {}),
      ...(form.region.trim() ? { region: form.region.trim().slice(0, 120) } : {}),
      ...(form.country.trim() ? { country: form.country.trim().slice(0, 60) } : {}),
      ...(year(form.vintage) ? { vintage: year(form.vintage) } : {}),
      ...(number(form.size) && Number.isInteger(number(form.size)) && number(form.size)! <= 3000 ? { size: number(form.size) } : {}),
      ...(form.location.trim() ? { location: form.location.trim().slice(0, 200) } : {}),
      ...(price !== undefined ? { purchasePrice: price } : {}),
      ...(value !== undefined
        ? { value: { amount: value, date: existing?.value?.amount === value ? existing.value.date : localDate(), source: existing?.value?.amount === value ? existing.value.source : "user" } }
        : {}),
      ...(form.grapes.trim() ? { grapes: form.grapes.split(/[,/;]/).map((grape) => grape.trim()).filter(Boolean).slice(0, 20) } : {}),
      ...(window ? { window } : {}),
      ...(form.notes.trim() ? { notes: form.notes.trim().slice(0, 4000) } : {}),
      ...(form.barcode ? { barcode: form.barcode } : {}),
    };
    saveInFlight.current = true;
    setSaving(true);
    try {
      if (existing) {
        await cellar.save({ ...fields, id: existing.id, quantity: existing.quantity, addedAt: existing.addedAt, tastings: existing.tastings } as Wine);
        navigation.goBack();
      } else {
        const quantity = Math.max(1, Math.min(100_000, Math.round(number(form.quantity) ?? 1)));
        const [id] = await cellar.add([{ ...fields, quantity }]);
        navigation.replace("WineDetail", { id });
      }
    } catch {
      Alert.alert(t("common.error"), t("cellar.actionError"));
    } finally {
      saveInFlight.current = false;
      setSaving(false);
    }
  };

  const field = (key: keyof Form, label: string, options: { keyboard?: "numeric" | "decimal-pad"; hint?: string; multiline?: boolean; placeholder?: string } = {}) => (
    <View style={styles.field}>
      <TextField
        label={label}
        value={String(form[key] ?? "")}
        onChangeText={(value: string) => {
          // Any change the person makes to the window becomes theirs.
          if (["from", "peakFrom", "peakUntil", "until"].includes(key)) setWindowSource("user");
          set(key, value as never);
        }}
        keyboardType={options.keyboard}
        multiline={options.multiline}
        placeholder={options.placeholder}
      />
      {options.hint ? <AppText variant="caption" style={{ color: colors.warning }}>{options.hint}</AppText> : null}
    </View>
  );

  return (
    <Screen
      contentStyle={styles.content}
      header={<ScreenHeader title={existing ? t("cellar.editWine") : t("cellar.newWine")} onBack={() => navigation.goBack()} />}
    >
      {draft?.uncertain?.length ? (
        <GlassPanel style={styles.panel}>
          <AppText variant="label">{t("cellar.reviewTitle")}</AppText>
          <AppText muted variant="caption">{t("cellar.reviewBody")}</AppText>
        </GlassPanel>
      ) : null}

      <GlassPanel style={styles.panel}>
        {field("name", t("cellar.name"), { hint: check("name"), placeholder: t("cellar.namePlaceholder") })}
        {field("producer", t("cellar.producer"), { hint: check("producer") })}
        <View style={styles.field}>
          <TextField
            label={t("cellar.appellation")}
            value={form.appellation}
            onChangeText={(value: string) => {
              setSuggesting(true);
              setForm((current) => ({ ...current, appellation: value, appellationId: undefined }));
            }}
            placeholder={t("cellar.appellationPlaceholder")}
          />
          {suggestions.length ? (
            <View style={[styles.suggestions, { borderColor: colors.border, backgroundColor: colors.backgroundElevated }]}>
              {suggestions.map((appellation) => (
                <Pressable key={appellation.id} accessibilityRole="button" onPress={() => pick(appellation)}
                  style={({ pressed }) => [styles.suggestion, { backgroundColor: pressed ? colors.chip : "transparent" }]}>
                  <AppText variant="label">{appellation.name}</AppText>
                  <AppText muted variant="caption">{`${appellation.region} · ${Object.keys(appellation.colors).map((color) => t(`cellar.color_${color}`)).join(", ")}`}</AppText>
                </Pressable>
              ))}
            </View>
          ) : null}
          {form.appellationId ? <AppText muted variant="caption">{t("cellar.catalogMatched")}</AppText> : null}
        </View>
        <View style={styles.field}>
          <AppText variant="label">{t("cellar.color")}</AppText>
          <SegmentedControl<WineColor>
            variant="buttons"
            value={form.color}
            options={WINE_COLORS.map((value) => ({ value, label: t(`cellar.color_${value}`) }))}
            onChange={(value) => set("color", value)}
          />
          {check("color") ? <AppText variant="caption" style={{ color: colors.warning }}>{check("color")}</AppText> : null}
        </View>
        <View style={styles.row}>
          <View style={styles.half}>{field("vintage", t("cellar.vintage"), { keyboard: "numeric", hint: check("vintage"), placeholder: "2020" })}</View>
          {existing ? null : <View style={styles.half}>{field("quantity", t("cellar.quantity"), { keyboard: "numeric", hint: check("quantity") })}</View>}
        </View>
        <View style={styles.row}>
          <View style={styles.half}>{field("region", t("cellar.region"))}</View>
          <View style={styles.half}>{field("size", t("cellar.size"), { keyboard: "numeric" })}</View>
        </View>
        {field("grapes", t("cellar.grapes"), { placeholder: t("cellar.grapesPlaceholder") })}
        {field("location", t("cellar.location"), { placeholder: t("cellar.locationPlaceholder") })}
      </GlassPanel>

      <GlassPanel style={styles.panel}>
        <AppText variant="label">{t("cellar.prices")}</AppText>
        <View style={styles.row}>
          <View style={styles.half}>{field("price", t("cellar.paidPerBottle"), { keyboard: "decimal-pad", hint: check("purchasePrice") })}</View>
          <View style={styles.half}>{field("value", t("cellar.valuePerBottle"), { keyboard: "decimal-pad" })}</View>
        </View>
        <AppText muted variant="caption">{t("cellar.valueHelp")}</AppText>
      </GlassPanel>

      <GlassPanel style={styles.panel}>
        <View style={styles.rowBetween}>
          <AppText variant="label">{t("cellar.window")}</AppText>
          <AppText muted variant="caption">{t(`cellar.source_${windowSource}`)}</AppText>
        </View>
        <View style={styles.row}>
          <View style={styles.half}>{field("from", t("cellar.windowFrom"), { keyboard: "numeric" })}</View>
          <View style={styles.half}>{field("until", t("cellar.windowUntil"), { keyboard: "numeric" })}</View>
        </View>
        <View style={styles.row}>
          <View style={styles.half}>{field("peakFrom", t("cellar.peakFrom"), { keyboard: "numeric" })}</View>
          <View style={styles.half}>{field("peakUntil", t("cellar.peakUntil"), { keyboard: "numeric" })}</View>
        </View>
        <PrimaryButton compact variant="ghost" icon={RefreshCw} label={t("cellar.windowEstimate")} disabled={!year(form.vintage)}
          onPress={() => setForm((current) => recomputeWindow(current))} />
        <AppText muted variant="caption">{t("cellar.windowHelp")}</AppText>
      </GlassPanel>

      <GlassPanel style={styles.panel}>
        {field("notes", t("cellar.notes"), { multiline: true })}
      </GlassPanel>

      <PrimaryButton label={existing ? t("common.save") : t("cellar.addToCellar")} disabled={saving} onPress={() => void save()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingBottom: spacing.xxl },
  panel: { gap: spacing.md, padding: spacing.md },
  field: { gap: 6 },
  row: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  half: { flex: 1, minWidth: 140 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  suggestions: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md, overflow: "hidden" },
  suggestion: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, minHeight: 48, justifyContent: "center" },
});

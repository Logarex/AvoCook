import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { CameraView, useCameraPermissions } from "expo-camera";
import { File } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { Camera, FileSpreadsheet, FileText, Image as ImageIcon } from "lucide-react-native";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Alert, Platform, StyleSheet, Switch, View } from "react-native";
import { AppText } from "../../components/AppText";
import { GlassPanel } from "../../components/GlassPanel";
import { PrimaryButton } from "../../components/PrimaryButton";
import { Screen } from "../../components/Screen";
import { ScreenHeader } from "../../components/ScreenHeader";
import { TextField } from "../../components/TextField";
import { wineTitle } from "../../features/cellar/cellar";
import { cellarFromCsv } from "../../features/cellar/cellarCsv";
import { wineIdFromQr } from "../../features/cellar/qrLabels";
import type { WineDraft } from "../../features/cellar/types";
import { useCellar } from "../../features/cellar/useCellar";
import { invoiceDrafts, invoiceRows, lookupWineBarcode, wineDraftFromText } from "../../features/cellar/wineText";
import { isDeviceScanAvailable, readPdfText, readPhotoText } from "../../features/import/localRecipeScan";
import type { RootStackParamList } from "../../navigation/types";
import { spacing, wineSwatches } from "../../theme/colors";
import { useAppTheme } from "../../theme/ThemeProvider";

type Props = NativeStackScreenProps<RootStackParamList, "CellarImport">;
type Review = { drafts: (WineDraft & { quantity: number })[]; selected: boolean[]; skipped: number; reason: "purchase" | "import" };

const isCancel = (error: unknown) => error instanceof Error && /cancel|aborted|dismiss/i.test(error.message);

async function pickPhoto(fromCamera: boolean) {
  if (fromCamera) {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return null;
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1 };
  const result = await (fromCamera ? ImagePicker.launchCameraAsync(options) : ImagePicker.launchImageLibraryAsync(options)).catch(() => null);
  return result && !result.canceled ? result.assets[0]?.uri ?? null : null;
}

export function CellarImportScreen({ navigation, route }: Props) {
  const { t, i18n } = useTranslation();
  const { colors } = useAppTheme();
  const cellar = useCellar();
  const mode = route.params.mode;
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<Review | null>(null);
  const [manualCode, setManualCode] = useState("");
  const scanAvailable = isDeviceScanAvailable();

  const run = async (task: () => Promise<void>) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      await task();
    } catch (error) {
      if (!isCancel(error)) Alert.alert(t("common.error"), t("cellar.importError"));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  const nothingFound = () =>
    Alert.alert(t("cellar.nothingFoundTitle"), t("cellar.nothingFound"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("cellar.addManual"), onPress: () => navigation.replace("WineEditor") },
    ]);

  const readLabel = (fromCamera: boolean) =>
    void run(async () => {
      const uri = await pickPhoto(fromCamera);
      if (!uri) return;
      const boxes = await readPhotoText(uri);
      const draft = wineDraftFromText(boxes.map((box) => ({ text: box.text, height: box.height })), "label");
      if (!draft) return nothingFound();
      navigation.replace("WineEditor", { draft });
    });

  const showInvoice = (lines: string[]) => {
    const drafts = invoiceDrafts(lines);
    if (!drafts.length) return nothingFound();
    setReview({ drafts, selected: drafts.map(() => true), skipped: 0, reason: "purchase" });
  };

  const readInvoicePhoto = (fromCamera: boolean) =>
    void run(async () => {
      const uri = await pickPhoto(fromCamera);
      if (!uri) return;
      showInvoice(invoiceRows(await readPhotoText(uri)));
    });

  const readInvoicePdf = () =>
    void run(async () => {
      const picked = await File.pickFileAsync({ mimeTypes: "application/pdf" });
      if (picked.canceled) return;
      showInvoice(await readPdfText(picked.result.uri));
    });

  const readFile = () =>
    void run(async () => {
      const picked = await File.pickFileAsync({
        mimeTypes: Platform.OS === "ios" ? ["public.comma-separated-values-text", "public.plain-text", "public.tab-separated-values-text"] : ["text/csv", "text/comma-separated-values", "text/plain", "text/tab-separated-values", "application/csv"],
      });
      if (picked.canceled) return;
      const result = cellarFromCsv(await picked.result.text());
      if (!result.drafts.length) {
        Alert.alert(t("cellar.nothingFoundTitle"), t("cellar.csvEmpty"));
        return;
      }
      setReview({ drafts: result.drafts, selected: result.drafts.map(() => true), skipped: result.skipped, reason: "import" });
    });

  const lookup = (code: string) =>
    void run(async () => {
      const draft = await lookupWineBarcode(code, i18n.language);
      if (!draft) return nothingFound();
      navigation.replace("WineEditor", { draft });
    });

  const scanned = (data: string) => {
    const wineId = wineIdFromQr(data);
    if (wineId) {
      if (cellar.wines.some((wine) => wine.id === wineId)) navigation.replace("WineDetail", { id: wineId });
      else Alert.alert(t("cellar.nothingFoundTitle"), t("cellar.qrUnknown"));
      return;
    }
    if (/^\d{8,14}$/.test(data)) lookup(data);
  };

  const confirm = () => {
    if (!review) return;
    const chosen = review.drafts.filter((_, index) => review.selected[index]);
    if (!chosen.length) return;
    void run(async () => {
      await cellar.add(chosen, review.reason);
      Alert.alert(t("cellar.importedTitle"), t("cellar.imported", { count: chosen.reduce((sum, draft) => sum + draft.quantity, 0) }));
      navigation.goBack();
    });
  };

  const title = t(`cellar.mode_${mode}`);

  return (
    <Screen contentStyle={styles.content} header={<ScreenHeader title={title} onBack={() => navigation.goBack()} />}>
      {busy ? (
        <View style={styles.busy}>
          <ActivityIndicator color={colors.primary} />
          <AppText muted>{t("cellar.reading")}</AppText>
        </View>
      ) : null}

      {review ? (
        <>
          <AppText>{t("cellar.reviewFound", { count: review.drafts.length })}</AppText>
          {review.skipped ? <AppText muted variant="caption">{t("cellar.reviewSkipped", { count: review.skipped })}</AppText> : null}
          <GlassPanel style={styles.list}>
            {review.drafts.map((draft, index) => (
              <View key={`${draft.name}-${index}`} style={[styles.reviewRow, { borderBottomColor: colors.border }]}>
                <View style={[styles.swatch, { backgroundColor: wineSwatches[draft.color] }]} />
                <View style={styles.grow}>
                  <AppText variant="label">{wineTitle(draft)}</AppText>
                  <AppText muted variant="caption">
                    {[t(`cellar.color_${draft.color}`), draft.producer, t("cellar.bottles", { count: draft.quantity }), draft.purchasePrice !== undefined ? `${draft.purchasePrice}` : undefined].filter(Boolean).join(" · ")}
                  </AppText>
                </View>
                <Switch
                  accessibilityLabel={wineTitle(draft)}
                  value={review.selected[index]}
                  onValueChange={(value) => setReview({ ...review, selected: review.selected.map((item, position) => (position === index ? value : item)) })}
                  trackColor={{ false: colors.border, true: Platform.OS === "android" ? colors.chip : colors.primary }}
                />
              </View>
            ))}
          </GlassPanel>
          <AppText muted variant="caption">{t("cellar.reviewHelp")}</AppText>
          <PrimaryButton label={t("cellar.addSelected", { count: review.selected.filter(Boolean).length })} disabled={busy || !review.selected.some(Boolean)} onPress={confirm} />
          <PrimaryButton label={t("common.cancel")} variant="ghost" onPress={() => setReview(null)} />
        </>
      ) : (
        <>
          <GlassPanel style={styles.panel}>
            <AppText>{t(`cellar.mode_${mode}Help`)}</AppText>
            <AppText muted variant="caption">{t("cellar.privacyLocal")}</AppText>
          </GlassPanel>

          {mode === "label" ? (
            scanAvailable ? (
              <>
                <PrimaryButton label={t("cellar.takePhoto")} icon={Camera} disabled={busy} onPress={() => readLabel(true)} />
                <PrimaryButton label={t("cellar.choosePhoto")} icon={ImageIcon} variant="secondary" disabled={busy} onPress={() => readLabel(false)} />
              </>
            ) : <AppText muted>{t("cellar.scanUnavailable")}</AppText>
          ) : null}

          {mode === "invoice" ? (
            <>
              {scanAvailable ? (
                <>
                  <PrimaryButton label={t("cellar.takePhoto")} icon={Camera} disabled={busy} onPress={() => readInvoicePhoto(true)} />
                  <PrimaryButton label={t("cellar.choosePhoto")} icon={ImageIcon} variant="secondary" disabled={busy} onPress={() => readInvoicePhoto(false)} />
                  <PrimaryButton label={t("cellar.choosePdf")} icon={FileText} variant="secondary" disabled={busy} onPress={readInvoicePdf} />
                </>
              ) : <AppText muted>{t("cellar.scanUnavailable")}</AppText>}
            </>
          ) : null}

          {mode === "file" ? (
            <PrimaryButton label={t("cellar.chooseFile")} icon={FileSpreadsheet} disabled={busy} onPress={readFile} />
          ) : null}

          {mode === "barcode" ? (
            <>
              <BarcodeCamera onScan={scanned} />
              <TextField label={t("cellar.barcodeManual")} value={manualCode} keyboardType="numeric" onChangeText={(value: string) => setManualCode(value.replace(/\D/g, ""))} />
              <PrimaryButton label={t("cellar.lookUp")} variant="secondary" disabled={busy || !/^\d{8,14}$/.test(manualCode)} onPress={() => lookup(manualCode)} />
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}

/** Reads bottle barcodes and AvoCook QR stickers. */
function BarcodeCamera({ onScan }: { onScan: (data: string) => void }) {
  const { t } = useTranslation();
  const [permission, requestPermission] = useCameraPermissions();
  const [failed, setFailed] = useState(false);
  const done = useRef(false);
  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) void requestPermission();
  }, [permission, requestPermission]);
  if (failed) return <AppText muted>{t("kitchen.cameraUnavailable")}</AppText>;
  if (!permission?.granted) {
    return permission?.canAskAgain ? (
      <PrimaryButton compact label={t("kitchen.cameraAccess")} onPress={() => void requestPermission()} />
    ) : <AppText muted>{t("kitchen.cameraUnavailable")}</AppText>;
  }
  return (
    <View style={styles.camera}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        onMountError={() => setFailed(true)}
        barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e", "qr"] }}
        onBarcodeScanned={({ data }) => {
          if (done.current) return;
          if (!wineIdFromQr(data) && !/^\d{8,14}$/.test(data)) return;
          done.current = true;
          onScan(data);
          setTimeout(() => { done.current = false; }, 2500);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md, paddingBottom: spacing.xxl },
  panel: { gap: spacing.xs, padding: spacing.md },
  busy: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  list: { padding: 0, overflow: "hidden" },
  reviewRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  swatch: { width: 10, height: 32, borderRadius: 5 },
  grow: { flex: 1, minWidth: 0, gap: 2 },
  camera: { height: 240, borderRadius: 20, overflow: "hidden" },
});

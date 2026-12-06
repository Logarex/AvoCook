import {
  AlertTriangle,
  Check,
  Copy,
  FileText,
  Mail,
  Bug,
  RefreshCw,
  Share2,
  Trash2,
  X
} from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View
} from "react-native";
import { useTranslation } from "react-i18next";
import { useSupportActions } from "../features/support/useSupportActions";
import { DisclosureSection } from "./DisclosureSection";
import { AppText } from "./AppText";
import { GlassPanel } from "./GlassPanel";
import { IconButton } from "./IconButton";
import { PrimaryButton } from "./PrimaryButton";
import { logService, type LogEntry } from "../features/logging/logService";
import { spacing } from "../theme/colors";
import { useAppTheme } from "../theme/ThemeProvider";

type Props = {
  visible: boolean;
  onClose: () => void;
  serverUrl?: string;
};

export function DebugLogModal({ visible, onClose, serverUrl }: Props) {
  const { t, i18n } = useTranslation();
  const { colors } = useAppTheme();
  const { openGithubIssue, contactByEmail } = useSupportActions();
  const [privateMode, setPrivateMode] = useState(logService.getPrivateMode());
  const [copied, setCopied] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>(() => logService.getLogs());

  useEffect(() => {
    if (visible) {
      setPrivateMode(logService.getPrivateMode());
      setLogs(logService.getLogs());
      setCopied(false);
    }
  }, [visible]);

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timeout);
  }, [copied]);

  if (!visible) return null;

  const isSelfSigned = logService.isLikelySelfSignedSslError();

  const handleRefresh = () => {
    setLogs(logService.getLogs());
  };

  const handleCopy = async () => {
    try {
      if (!(await logService.copyLogsToClipboard(serverUrl))) {
        Alert.alert(t("logs.exportFailedTitle"), t("logs.exportFailed"));
        return false;
      }
      setCopied(true);
      return true;
    } catch {
      Alert.alert(t("logs.exportFailedTitle"), t("logs.exportFailed"));
      return false;
    }
  };

  const handleShare = async () => {
    try {
      if (!(await logService.shareLogReport(serverUrl))) {
        Alert.alert(t("logs.exportFailedTitle"), t("logs.exportFailed"));
      }
    } catch {
      Alert.alert(t("logs.exportFailedTitle"), t("logs.exportFailed"));
    }
  };

  const handleClear = () => {
    logService.clearLogs();
    setLogs([]);
  };

  return (
    <Modal
      animationType="slide"
      transparent
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <GlassPanel variant="glass" style={styles.modalCard}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <FileText color={colors.primary} size={22} />
              <AppText variant="subtitle" style={{ flexShrink: 1 }}>
                {t("auth.debugLogsTitle", "Logs & Débogage")}
              </AppText>
            </View>
            <IconButton
              icon={RefreshCw}
              label={t("logs.refresh")}
              onPress={handleRefresh}
              style={styles.closeBtn}
            />
            <IconButton
              icon={X}
              label={t("common.close", "Fermer")}
              onPress={onClose}
              style={styles.closeBtn}
            />
          </View>

          <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: spacing.sm }} nestedScrollEnabled>
          <View style={styles.subHeader}>
            <AppText style={{ flex: 1 }}>{t("diagnostics.privacy")}</AppText>
            <Switch
              accessibilityLabel={t("diagnostics.privacy")}
              value={privateMode}
              onValueChange={(enabled) => {
                logService.setPrivateMode(enabled);
                setPrivateMode(enabled);
                setLogs(logService.getLogs());
              }}
            />
          </View>
          <DisclosureSection title={t("ui.details")}><AppText muted variant="caption">{t("diagnostics.help")}</AppText></DisclosureSection>

          {isSelfSigned ? (
            <View style={[styles.sslBanner, { backgroundColor: colors.danger + "15", borderColor: colors.danger + "40" }]}>
              <AlertTriangle color={colors.danger} size={20} style={{ marginTop: 2 }} />
              <View style={styles.sslBannerContent}>
                <AppText variant="label" style={{ color: colors.danger }}>
                  {t("auth.sslWarningTitle", "Certificat SSL / TLS Auto-signé Détecté")}
                </AppText>
                <AppText variant="caption" style={{ color: colors.text, marginTop: 2 }}>
                  {t(
                    "auth.selfSignedNotice",
                    "Les certificats auto-signés sont bloqués par Android par défaut au niveau TLS. Aucune requête n'atteint le serveur Nextcloud (d'où des logs serveur vides). Utilisez un certificat valide (ex: Let's Encrypt) ou ajoutez le certificat aux certificats de confiance Android."
                  )}
                </AppText>
              </View>
            </View>
          ) : null}

          <View style={styles.subHeader}>
            <AppText muted variant="caption">
              {t("auth.logCount", "{{count}} entrées enregistrées", { count: logs.length })}
            </AppText>
            {logs.length > 0 ? (
              <Pressable onPress={handleClear} style={styles.clearBtn}>
                <Trash2 color={colors.textMuted} size={14} />
                <AppText muted variant="caption">
                  {t("common.clear", "Effacer")}
                </AppText>
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            style={[styles.logsScroll, { backgroundColor: colors.background + "80", borderColor: colors.border }]}
            contentContainerStyle={styles.logsScrollContent}
            nestedScrollEnabled
          >
            {logs.length === 0 ? (
              <AppText muted style={styles.emptyText}>
                {t("auth.noLogsYet", "Aucun log enregistré pour le moment.")}
              </AppText>
            ) : (
              logs.map((log) => (
                <View key={log.id} style={styles.logItem}>
                  <View style={styles.logHeader}>
                    <AppText
                      variant="caption"
                      style={[
                        styles.logBadge,
                        {
                          color:
                            log.level === "ERROR"
                              ? colors.danger
                              : log.level === "WARN"
                              ? "#f59e0b"
                              : log.level === "NETWORK"
                              ? colors.primary
                              : colors.textMuted
                        }
                      ]}
                    >
                      [{log.level}] [{log.tag}]
                    </AppText>
                    <AppText muted variant="caption" style={styles.logTime}>
                      {new Date(log.timestamp).toLocaleTimeString(i18n.language, { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })}
                    </AppText>
                  </View>
                  <AppText style={styles.logMessage}>{log.message}</AppText>
                  {log.details ? (
                    <AppText muted variant="caption" style={styles.logDetails}>
                      {log.details}
                    </AppText>
                  ) : null}
                </View>
              ))
            )}
          </ScrollView>

          <View style={styles.actions}>
            <PrimaryButton icon={Mail} label={t("diagnostics.email")} variant="ghost" style={{ flex: 1 }}
              onPress={() => void (async () => { if (await handleCopy()) contactByEmail(); })()} />
            <PrimaryButton icon={Bug} label={t("diagnostics.issue")} variant="ghost" style={{ flex: 1 }}
              onPress={() => void (async () => { if (await handleCopy()) openGithubIssue(); })()} />
          </View>
          <View style={styles.actions}>
            <PrimaryButton
              icon={copied ? Check : Copy}
              label={copied ? t("auth.copied", "Copié !") : t("common.copy", "Copier")}
              onPress={() => void handleCopy()}
              style={{ flex: 1 }}
            />
            <PrimaryButton
              icon={Share2}
              label={t("common.share", "Partager")}
              onPress={() => void handleShare()}
              variant="ghost"
              style={{ flex: 1 }}
            />
          </View>
          </ScrollView>
        </GlassPanel>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.md
  },
  modalCard: {
    width: "100%",
    maxHeight: "85%",
    borderRadius: 20,
    padding: spacing.md,
    gap: spacing.sm
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    flex: 1,
    minWidth: 0
  },
  closeBtn: {
    height: 36,
    width: 36
  },
  sslBanner: {
    flexDirection: "row",
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: 12,
    borderWidth: 1
  },
  sslBannerContent: {
    flex: 1
  },
  subHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.xs
  },
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4
  },
  logsScroll: {
    maxHeight: 280,
    borderRadius: 12,
    borderWidth: 1
  },
  logsScrollContent: {
    padding: spacing.sm,
    gap: spacing.xs
  },
  emptyText: {
    textAlign: "center",
    paddingVertical: spacing.md
  },
  logItem: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(150,150,150,0.2)",
    paddingBottom: spacing.xs
  },
  logHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  logBadge: {
    fontWeight: "600",
    fontSize: 11
  },
  logTime: {
    fontSize: 10
  },
  logMessage: {
    fontSize: 12,
    marginTop: 2
  },
  logDetails: {
    fontSize: 11,
    marginTop: 2,
    fontFamily: Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" })
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.xs
  }
});

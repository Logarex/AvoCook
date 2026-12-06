import React, { useState } from "react";
import { Alert, KeyboardAvoidingView, Linking, Modal, Platform, ScrollView, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Mail, Bug, X } from "lucide-react-native";
import { feedbackUrl, MAX_FEEDBACK_LENGTH } from "../features/support/feedback";
import { spacing } from "../theme/colors";
import { AppText } from "./AppText";
import { ChoiceField } from "./ChoiceField";
import { GlassPanel } from "./GlassPanel";
import { IconButton } from "./IconButton";
import { PrimaryButton } from "./PrimaryButton";
import { TextField } from "./TextField";

export function FeedbackModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const [topic, setTopic] = useState("design");
  const [message, setMessage] = useState("");
  const [opening, setOpening] = useState(false);
  async function open(destination: "email" | "github") {
    if (!message.trim() || opening) return;
    setOpening(true);
    try {
      await Linking.openURL(feedbackUrl(destination, t(`feedback.${topic}`), message, `${Platform.OS} ${Platform.Version}`));
    } catch {
      Alert.alert(t("feedback.failed"), t("feedback.failedHelp"));
    } finally { setOpening(false); }
  }
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: spacing.md, backgroundColor: "rgba(0,0,0,0.6)" }}>
        <GlassPanel style={{ width: "100%", maxWidth: 560, maxHeight: "85%", padding: spacing.md, gap: spacing.sm }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            <AppText variant="subtitle" style={{ flex: 1 }}>{t("feedback.title")}</AppText>
            <IconButton icon={X} label={t("common.close")} onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }} contentContainerStyle={{ gap: spacing.sm }}>
            <ChoiceField label={t("feedback.topic")} value={topic} onChange={setTopic}
              options={["design", "features", "problem"].map((value) => ({ value, label: t(`feedback.${value}`) }))} />
            <TextField label={t("feedback.message")} value={message} onChangeText={setMessage} multiline maxLength={MAX_FEEDBACK_LENGTH} />
            <AppText muted variant="caption">{t("feedback.help")}</AppText>
            <PrimaryButton icon={Mail} label={t("feedback.email")} disabled={!message.trim() || opening} onPress={() => void open("email")} />
            <PrimaryButton icon={Bug} label={t("feedback.github")} variant="ghost" disabled={!message.trim() || opening} onPress={() => void open("github")} />
          </ScrollView>
        </GlassPanel>
      </KeyboardAvoidingView>
    </Modal>
  );
}

import { Carrot, Check, CookingPot } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import { AppText } from "../../components/AppText";
import { markdownToPlainText } from "../../features/markdown/markdown";
import { spacing } from "../../theme/colors";
import { useAppTheme } from "../../theme/ThemeProvider";

export function StepTag({ kind, label, onPress, selected }: {
  kind: "ingredients" | "tools";
  label: string;
  onPress?: () => void;
  selected?: boolean;
}) {
  const { colors } = useAppTheme();
  const { t } = useTranslation();
  const text = markdownToPlainText(label);
  const Icon = selected ? Check : kind === "ingredients" ? Carrot : CookingPot;
  const contents = (
    <>
      <Icon color={colors.primary} size={15} />
      <AppText variant="caption" style={styles.label}>{text}</AppText>
    </>
  );
  const style = [styles.tag, { borderColor: selected ? colors.primary : colors.border, backgroundColor: colors.input }];
  return onPress ? (
    <Pressable
      accessibilityLabel={`${t(`editor.${kind}`)}: ${text}`}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[style, styles.target]}
    >
      {contents}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={`${t(`editor.${kind}`)}: ${text}`} style={style}>{contents}</View>
  );
}

export function StepTags({ ingredients, tools }: { ingredients: string[]; tools: string[] }) {
  if (!ingredients.length && !tools.length) return null;
  return (
    <View style={styles.list}>
      {ingredients.map((label, index) => <StepTag key={`ingredient-${index}`} kind="ingredients" label={label} />)}
      {tools.map((label, index) => <StepTag key={`tool-${index}`} kind="tools" label={label} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginTop: spacing.xs },
  tag: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.xs,
    maxWidth: "100%",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  label: { flexShrink: 1 },
  target: { minHeight: 44 },
});

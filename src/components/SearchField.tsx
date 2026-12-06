import { Search, X } from "lucide-react-native";
import React from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  StyleProp,
  StyleSheet,
  TextInput,
  ViewStyle
} from "react-native";
import { GlassSurface } from "./GlassSurface";
import { radius, spacing } from "../theme/colors";
import { useAppTheme } from "../theme/ThemeProvider";

type SearchFieldProps = {
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  style?: StyleProp<ViewStyle>;
  autoFocus?: boolean;
};

export function SearchField({
  placeholder,
  value,
  onChangeText,
  style,
  autoFocus = false
}: SearchFieldProps) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  const [internalValue, setInternalValue] = React.useState(value);

  React.useEffect(() => {
    setInternalValue(value);
  }, [value]);

  const handleChangeText = (text: string) => {
    setInternalValue(text);
    onChangeText(text);
  };

  return (
    <GlassSurface
      style={[
        styles.container,
        {
          borderColor: colors.border,
          shadowColor: colors.shadow
        },
        style
      ]}
    >
      <Search color={colors.textMuted} size={19} strokeWidth={2} />
      <TextInput
        accessibilityLabel={placeholder}
        autoCapitalize="none"
        autoFocus={autoFocus}
        autoCorrect={false}
        onChangeText={handleChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        returnKeyType="search"
        selectionColor={colors.primary}
        style={[styles.input, { color: colors.text }]}
        value={internalValue}
      />
      {value ? (
        <Pressable
          accessibilityLabel={t("common.clearSearch")}
          accessibilityRole="button"
          hitSlop={6}
          onPress={() => onChangeText("")}
          style={[styles.clear, { backgroundColor: colors.chip }]}
        >
          <X color={colors.textMuted} size={16} strokeWidth={2.5} />
        </Pressable>
      ) : null}
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  clear: {
    alignItems: "center",
    borderRadius: radius.pill,
    height: 30,
    justifyContent: "center",
    width: 30
  },
  container: {
    alignItems: "center",
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 54,
    paddingHorizontal: spacing.md,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18
  },
  input: {
    flex: 1,
    fontSize: 17,
    minWidth: 0,
    paddingVertical: spacing.sm
  }
});

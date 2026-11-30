import { Pressable, StyleSheet, View } from "react-native";
import { selectionFeedback } from "../features/accessibility/haptics";
import { radius, spacing } from "../theme/colors";
import { useAppTheme } from "../theme/ThemeProvider";
import { AppText } from "./AppText";
import { GlassSurface } from "./GlassSurface";

type SegmentedOption<T extends string> = {
  label: string;
  value: T;
};

type SegmentedControlProps<T extends string> = {
  options: SegmentedOption<T>[];
  variant?: "native" | "buttons";
  value: T;
  onChange: (value: T) => void;
};

/**
 * Choices side by side. The default look is the one of the mockups: a light
 * glass rail with an outline, and the chosen option as a raised white pill.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  variant = "native",
}: SegmentedControlProps<T>) {
  const { colors, isDark } = useAppTheme();
  const buttons = variant === "buttons";
  const Container = buttons ? View : GlassSurface;
  return (
    <Container
      accessibilityRole={buttons ? undefined : "tablist"}
      style={buttons ? styles.buttons : [styles.rail, { borderColor: colors.border, shadowColor: colors.shadow }, isDark && { backgroundColor: colors.backgroundElevated }]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            accessibilityLabel={option.label}
            accessibilityRole={buttons ? "button" : "tab"}
            accessibilityState={{ selected }}
            key={option.value}
            hitSlop={{ top: 4, bottom: 4 }}
            onPress={() => {
              if (value !== option.value) {
                selectionFeedback();
                onChange(option.value);
              }
            }}
            style={({ pressed }) => [
              styles.option,
              buttons && { flex: options.length > 3 ? undefined : 1, flexBasis: options.length > 3 ? "47%" : undefined, flexGrow: 1, minWidth: 0, borderRadius: 14, borderWidth: 1, borderColor: selected ? colors.primary : colors.border },
              buttons
                ? { backgroundColor: selected ? colors.primary : colors.backgroundElevated }
                : selected && [styles.selected, { backgroundColor: isDark ? colors.chip : colors.backgroundElevated, shadowColor: colors.shadow }, isDark && { borderWidth: 1, borderColor: colors.primary }],
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <AppText
              numberOfLines={2}
              variant="label"
              style={[
                styles.optionLabel,
                { color: buttons && selected ? colors.textInverted : isDark && selected ? colors.primaryStrong : colors.text, fontWeight: selected ? "700" : "500" },
              ]}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </Container>
  );
}

const styles = StyleSheet.create({
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  rail: {
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: spacing.xxs,
    padding: 4,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
  },
  selected: {
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.9,
    shadowRadius: 4,
  },
  option: {
    alignItems: "center",
    borderRadius: radius.pill,
    flex: 1,
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
  },
  optionLabel: {
    flexShrink: 1,
    textAlign: "center",
  },
});

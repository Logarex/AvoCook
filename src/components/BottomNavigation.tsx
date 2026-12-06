import {
  BookOpen,
  Refrigerator,
  CalendarDays,
  Globe,
  Search,
  ShoppingCart,
  X,
  Wine,
  type LucideIcon,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { useEffect, useMemo, useState } from "react";
import { Keyboard, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { radius, spacing } from "../theme/colors";
import { useAppTheme } from "../theme/ThemeProvider";
import { getBottomNavigationPadding } from "../utils/safeArea";
import { AppText } from "./AppText";
import { GlassSurface } from "./GlassSurface";
import { NativeTabBar } from "./NativeGlassControls";
import { useMainTabs, type MainTab } from "../features/preferences/mainTabs";
import { useBottomSearchState } from "../features/search/BottomSearch";
import { SearchField } from "./SearchField";

export type BottomNavigationTab = MainTab;

type BottomNavigationProps = {
  current: BottomNavigationTab;
  onNavigate: (tab: BottomNavigationTab) => void;
  rail?: boolean;
};

const allTabs: Record<BottomNavigationTab, { icon: LucideIcon; labelKey: string; symbol: string }> = {
  recipes: { icon: BookOpen, labelKey: "recipes.title", symbol: "book.closed" },
  planning: { icon: CalendarDays, labelKey: "tabs.meals", symbol: "calendar" },
  kitchen: { icon: Refrigerator, labelKey: "tabs.stores", symbol: "refrigerator" },
  shoppingList: { icon: ShoppingCart, labelKey: "shoppingList.title", symbol: "cart" },
  community: { icon: Globe, labelKey: "community.title", symbol: "globe" },
  cellar: { icon: Wine, labelKey: "cellar.title", symbol: "wineglass" },
};

const SEARCH_BUTTON = 62;

const parentTab: Partial<Record<BottomNavigationTab, BottomNavigationTab>> = { community: "recipes", cellar: "kitchen" };

export function visibleTabFor(current: BottomNavigationTab, visible: BottomNavigationTab[]): BottomNavigationTab {
  return visible.includes(current) ? current : parentTab[current] ?? current;
}

export function BottomNavigation({
  current: currentRoute,
  onNavigate,
  rail = false,
}: BottomNavigationProps) {
  const { t } = useTranslation();
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { tabs: visible } = useMainTabs();
  const search = useBottomSearchState();
  // A new list makes the system bar rebuild its tabs (a visible flicker): only send one when it changes.
  const tabKey = visible.join(",");
  const nativeItems = useMemo(
    () => visible.map((id) => ({ id, title: t(allTabs[id].labelKey), symbol: allTabs[id].symbol })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tabKey, t],
  );
  const keyboard = useKeyboardHeight();
  const tabs = visible.map((id) => ({ id, ...allTabs[id] }));
  // Community lives in Recipes and the cellar in Stores when they have no tab of their own.
  const current = visibleTabFor(currentRoute, visible);

  // Always there on iOS, so the bar keeps the same width from one tab to the next.
  const showSearch = Platform.OS === "ios" && search.available;
  const searchButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={search.open ? t("common.close") : search.entry?.placeholder ?? t("home.searchRecipes")}
      accessibilityState={{ expanded: search.open }}
      onPress={() => {
        if (search.open) {
          Keyboard.dismiss();
          search.setOpen(false);
        } else if (search.entry) search.setOpen(true);
        else {
          // Nothing to search here (meals, shopping): search the recipes.
          search.openWhenReady();
          onNavigate("recipes");
        }
      }}
      style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
    >
      <GlassSurface interactive style={[styles.searchButton, { borderColor: colors.border, shadowColor: colors.shadow }]}>
        {search.open ? <X color={colors.text} size={22} strokeWidth={2} /> : <Search color={colors.text} size={22} strokeWidth={2} />}
        {!search.open && search.entry?.value ? <View style={[styles.searchDot, { backgroundColor: colors.primary }]} /> : null}
      </GlassSurface>
    </Pressable>
  );
  const searchField = search.open && search.entry ? (
    <SearchField
      autoFocus
      placeholder={search.entry.placeholder}
      value={search.entry.value}
      onChangeText={search.entry.onChangeText}
      style={styles.searchField}
    />
  ) : null;

  // UIKit handles accessibility/transparency itself. Waiting for the async glass
  // preference replaces the whole bar just after its first appearance.
  if (NativeTabBar && !rail) {
    return (
      <>
        <NativeTabBar
          colorScheme={isDark ? "dark" : "light"}
          style={[styles.nativeBar, { height: 64 + Math.max(insets.bottom, 0) }, showSearch && { right: SEARCH_BUTTON + spacing.sm + Math.max(insets.right, 0) }]}
          selected={current}
          tintColor={colors.primaryStrong}
          unselectedTintColor={colors.textMuted}
          items={nativeItems}
          onSelect={({ nativeEvent: { id } }) => {
            if (id !== current && tabs.some((tab) => tab.id === id))
              onNavigate(id as BottomNavigationTab);
          }}
        />
        {showSearch ? (
          <View
            pointerEvents="box-none"
            style={[
              styles.nativeSearch,
              searchField ? { left: Math.max(insets.left, 0) + spacing.md } : null,
              // The system bar floats about 12 pt above the home indicator area: sit on the same line.
              { bottom: searchField && keyboard > 0 ? keyboard + spacing.xs : Math.max(insets.bottom - 12, spacing.sm), right: Math.max(insets.right, 0) + spacing.md },
            ]}
          >
            {searchField}
            {searchButton}
          </View>
        ) : null}
      </>
    );
  }

  if (rail) {
    return (
      <View style={[styles.rail, { paddingTop: Math.max(insets.top, spacing.md), paddingBottom: Math.max(insets.bottom, spacing.md), paddingLeft: Math.max(insets.left, 0) + spacing.xs }]}>
        <GlassSurface interactive style={[styles.railSurface, { borderColor: colors.border }]}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.railContent}>
            {tabs.map((tab) => (
              <BottomNavigationItem key={tab.id} active={current === tab.id} icon={tab.icon} label={t(tab.labelKey)} rail onPress={() => { if (tab.id !== current) onNavigate(tab.id); }} />
            ))}
          </ScrollView>
        </GlassSurface>
      </View>
    );
  }

  const lifted = search.open && keyboard > 0;
  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        { bottom: lifted ? keyboard + spacing.xs : getBottomNavigationPadding(insets.bottom), left: Math.max(insets.left, 0) + spacing.md, right: Math.max(insets.right, 0) + spacing.md },
        Platform.OS === "android" && styles.androidWrap,
      ]}
    >
      <View style={styles.row}>
        {searchField ?? (
          <GlassSurface
            style={[
              styles.bar,
              { borderColor: colors.border, shadowColor: colors.shadow },
              Platform.OS === "android" && [
                styles.androidBar,
                { paddingBottom: Math.max(insets.bottom, spacing.xs) },
              ],
            ]}
          >
            {tabs.map((tab) => (
              <BottomNavigationItem
                key={tab.id}
                active={current === tab.id}
                icon={tab.icon}
                label={t(tab.labelKey)}
                onPress={() => { if (tab.id !== current) onNavigate(tab.id); }}
              />
            ))}
          </GlassSurface>
        )}
        {showSearch ? searchButton : null}
      </View>
    </View>
  );
}

/** Height of the on-screen keyboard, so the open search field sits just above it. */
function useKeyboardHeight() {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", (event) => setHeight(event.endCoordinates.height));
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
}

function BottomNavigationItem({
  active,
  icon: Icon,
  label,
  onPress,
  rail = false,
}: {
  active: boolean;
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  rail?: boolean;
}) {
  const { colors } = useAppTheme();
  const foreground = active ? colors.primaryStrong : colors.textMuted;

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.item,
        rail && styles.railItem,
        {
          backgroundColor: active ? colors.chip : "transparent",
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <Icon color={foreground} size={23} strokeWidth={active ? 2.3 : 1.8} />
      <AppText
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        variant="caption"
        style={[
          styles.label,
          rail && styles.railLabel,
          { color: foreground },
          Platform.OS === "android" && { fontSize: 12, lineHeight: 16 },
        ]}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rail: { flex: 1, paddingRight: spacing.xs },
  railSurface: { flex: 1, borderRadius: 28, padding: spacing.xxs },
  railContent: { flexGrow: 1, justifyContent: "center", gap: spacing.xs },
  railItem: { flex: 0, minHeight: 68, paddingVertical: spacing.sm, paddingHorizontal: spacing.xxs, borderRadius: 22 },
  railLabel: { textAlign: "center", fontSize: 11, lineHeight: 15 },
  androidWrap: { left: 0, right: 0, bottom: 0 },
  androidBar: {
    borderRadius: 0,
    maxWidth: undefined,
    paddingTop: spacing.xs,
    paddingHorizontal: spacing.md,
    elevation: 0,
    shadowOpacity: 0,
    borderWidth: 0,
  },
  nativeBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  wrap: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    alignItems: "center",
  },
  nativeSearch: { position: "absolute", flexDirection: "row", alignItems: "center", gap: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, width: "100%", maxWidth: 600 },
  searchField: { flex: 1, minHeight: 60 },
  searchButton: {
    width: SEARCH_BUTTON,
    height: SEARCH_BUTTON,
    borderRadius: SEARCH_BUTTON / 2,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
  },
  searchDot: { position: "absolute", top: 14, right: 14, width: 9, height: 9, borderRadius: 5 },
  bar: {
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: spacing.xxs,
    padding: spacing.xxs,
    flex: 1,
    maxWidth: 520,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 4,
  },
  item: {
    alignItems: "center",
    borderRadius: radius.pill,
    flex: 1,
    gap: 2,
    justifyContent: "center",
    minHeight: 56,
    minWidth: 0,
    paddingHorizontal: spacing.xxs,
    paddingVertical: spacing.xxs,
  },
  label: {
    flexShrink: 1,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "600",
  },
});

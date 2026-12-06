import React from "react";
import { StyleSheet, View, useWindowDimensions , Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ContentViewportContext } from "../hooks/contentViewport";
import { getNavigationLayout } from "../utils/adaptiveLayout";
import { useAppTheme } from "../theme/ThemeProvider";
import { BottomNavigation, type BottomNavigationTab } from "./BottomNavigation";
import { BottomSearchProvider } from "../features/search/BottomSearch";

export function AdaptiveNavigationLayout({ children, current, onNavigate }: {
  children?: React.ReactNode;
  current?: BottomNavigationTab;
  onNavigate: (tab: BottomNavigationTab) => void;
}) {
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  // Search placement belongs to the viewport, including while a detail screen
  // covers a mounted main screen during a native-stack transition.
  const compact = !getNavigationLayout(width, fontScale, insets.left, insets.right).navigationRail;
  const layout = getNavigationLayout(width, fontScale, insets.left, insets.right, Boolean(current));
  const navigation = <BottomNavigation current={current ?? "recipes"} onNavigate={onNavigate} rail={layout.navigationRail} />;

  return (
    <BottomSearchProvider available={Platform.OS === "ios" && compact}>
    <ContentViewportContext.Provider value={{ width: layout.contentWidth, navigationRail: layout.navigationRail }}>
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        {/* Keep the navigator mounted when the navigation layout changes. */}
        <View style={{ width: layout.railWidth }}>{layout.navigationRail ? navigation : null}</View>
        <View style={styles.content}>
          {children}
          {!layout.navigationRail ? (
            <View
              pointerEvents={current ? "box-none" : "none"}
              accessibilityElementsHidden={!current}
              importantForAccessibility={current ? "auto" : "no-hide-descendants"}
              style={[styles.overlay, { opacity: current ? 1 : 0 }]}
            >
              {/* Keep the native bar ready when returning from a detail screen. */}
              {navigation}
            </View>
          ) : null}
        </View>
      </View>
    </ContentViewportContext.Provider>
    </BottomSearchProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: "row" },
  content: { flex: 1, minWidth: 0 },
  overlay: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0 },
});

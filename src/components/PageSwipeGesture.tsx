import React from "react";
import { StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { adjacentMainTab, useMainTabs, type MainTab } from "../features/preferences/mainTabs";
import { navigateToMainTab } from "../navigation/mainTabNavigation";
import type { RootStackParamList } from "../navigation/types";

type PageSwipeGestureProps = {
  children: React.ReactNode;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  /** Swipes open the neighbouring tabs the person chose. */
  tab?: MainTab;
};

const SWIPE_DISTANCE = 72;
const SWIPE_VELOCITY = 700;
/** Width of the strip along each side where a tab swipe can start. */
export const EDGE_WIDTH = 28;

export function PageSwipeGesture({
  children,
  onSwipeLeft: swipeLeft,
  onSwipeRight: swipeRight,
  tab
}: PageSwipeGestureProps) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { tabs } = useMainTabs();
  const neighbour = (step: 1 | -1) => {
    const next = tab ? adjacentMainTab(tabs, tab, step) : undefined;
    return next ? () => navigateToMainTab(navigation.navigate, next, step === 1 ? "slide_from_right" : "slide_from_left") : undefined;
  };
  const onSwipeLeft = swipeLeft ?? neighbour(1);
  const onSwipeRight = swipeRight ?? neighbour(-1);
  const gesture = React.useMemo(() => {
    const swipe = (side: "left" | "right") =>
      Gesture.Pan()
        // Only a swipe that starts at the screen edge changes tab: lists that
        // scroll sideways (chips, wines, community) keep their own swipes.
        .hitSlop(side === "left" ? { left: 0, width: EDGE_WIDTH } : { right: 0, width: EDGE_WIDTH })
        .activeOffsetX([-20, 20])
        .failOffsetY([-18, 18])
        .onEnd((event) => {
          const isFastSwipe = Math.abs(event.velocityX) > SWIPE_VELOCITY;
          const isLongSwipe = Math.abs(event.translationX) > SWIPE_DISTANCE;
          if (!isFastSwipe && !isLongSwipe) return;
          if (side === "right" && event.translationX < 0 && onSwipeLeft) runOnJS(onSwipeLeft)();
          if (side === "left" && event.translationX > 0 && onSwipeRight) runOnJS(onSwipeRight)();
        });
    return Gesture.Race(swipe("left"), swipe("right"));
  }, [onSwipeLeft, onSwipeRight]);

  return (
    <GestureDetector gesture={gesture}>
      <View style={styles.container}>{children}</View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  }
});

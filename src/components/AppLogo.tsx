import type { StyleProp, ViewStyle } from "react-native";
import Svg, { Circle, Ellipse, Rect } from "react-native-svg";
import { lightColors } from "../theme/colors";

/** The AvoCook logo always keeps its own colours, whatever the palette or theme. */
const LOGO = {
  body: lightColors.primary,
  plate: "#FFFFFF",
  yolk: lightColors.accent,
  leftLeaf: lightColors.secondary,
  rightLeaf: lightColors.primary,
  base: lightColors.primaryStrong,
};

export function AppLogo({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <Svg accessible={false} viewBox="0 0 1024 1024" style={style}>
      <Circle cx="512" cy="512" r="326" fill={LOGO.body} />
      <Circle cx="512" cy="502" r="197" fill={LOGO.plate} />
      <Circle cx="512" cy="516" r="130" fill={LOGO.yolk} />
      <Ellipse cx="422" cy="286" rx="72" ry="130" fill={LOGO.leftLeaf} />
      <Ellipse cx="600" cy="282" rx="70" ry="128" fill={LOGO.rightLeaf} />
      <Rect x="250" y="748" width="524" height="64" fill={LOGO.base} />
    </Svg>
  );
}

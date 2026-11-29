import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import { recipeArt, RECIPE_ART_BACKGROUND, type RecipeArt } from "../features/recipes/recipeArt";
import { useAppTheme } from "../theme/ThemeProvider";

/** The dish itself, drawn on a 100 × 100 plate centred at 50, 50. */
function Dish({ art }: { art: RecipeArt }) {
  switch (art) {
    case "fish":
      return (
        <G>
          <G rotation={-14} origin="50, 50">
            <Rect x={24} y={34} width={46} height={26} rx={7} fill="#EF8A5F" />
            <Path d="M30 42h34M30 48h34M30 54h30" stroke="#F8C2A6" strokeWidth={3} strokeLinecap="round" />
          </G>
          <Path d="M28 70l26-4M32 75l24-4M36 66l22-3" stroke="#4F8A3C" strokeWidth={3.5} strokeLinecap="round" />
          <Circle cx={72} cy={68} r={7} fill="#F2CF52" />
          <Circle cx={72} cy={68} r={4} fill="#F8E39A" />
        </G>
      );
    case "soup":
      return (
        <G>
          <Circle cx={50} cy={50} r={26} fill="#E2872F" />
          <Circle cx={50} cy={50} r={26} fill="none" stroke="#C8701F" strokeWidth={2} />
          <Path d="M40 48c4-8 16-8 18 0s-8 10-12 4" stroke="#F7E6CF" strokeWidth={3} fill="none" strokeLinecap="round" />
          <Circle cx={62} cy={58} r={1.8} fill="#3E5A2A" />
          <Circle cx={66} cy={54} r={1.5} fill="#3E5A2A" />
        </G>
      );
    case "salad":
      return (
        <G>
          <Ellipse cx={42} cy={46} rx={18} ry={11} fill="#6FA55A" rotation={-20} origin="42, 46" />
          <Ellipse cx={58} cy={46} rx={18} ry={11} fill="#5C9448" rotation={18} origin="58, 46" />
          <Ellipse cx={50} cy={56} rx={20} ry={10} fill="#83B86C" />
          <Circle cx={38} cy={62} r={6} fill="#D9473B" />
          <Circle cx={62} cy={62} r={6} fill="#D9473B" />
          <Circle cx={54} cy={40} r={4} fill="#F3E7B5" />
        </G>
      );
    case "gratin":
      return (
        <G>
          <Rect x={22} y={30} width={56} height={40} rx={8} fill="#E0A94A" />
          <Rect x={22} y={30} width={56} height={40} rx={8} fill="none" stroke="#B9822B" strokeWidth={2} />
          {[[34, 42], [50, 40], [66, 44], [40, 58], [58, 57]].map(([cx, cy]) => (
            <G key={`${cx}-${cy}`}>
              <Circle cx={cx} cy={cy} r={6} fill="#7FA857" />
              <Circle cx={cx + 2} cy={cy - 3} r={1.6} fill="#B5462E" />
            </G>
          ))}
        </G>
      );
    case "dessert":
      return (
        <G>
          <Path d="M26 60l24-26 24 26z" fill="#5A3324" />
          <Rect x={26} y={60} width={48} height={10} rx={2} fill="#7A4630" />
          <Path d="M26 60l24-26 24 26" fill="none" stroke="#3E2217" strokeWidth={2} strokeLinejoin="round" />
          <Circle cx={50} cy={34} r={5} fill="#C2303F" />
          <Path d="M30 74h40" stroke="#F1E1D0" strokeWidth={3} strokeLinecap="round" />
        </G>
      );
    case "pancakes":
      return (
        <G>
          {[64, 56, 48, 40].map((cy) => (
            <Ellipse key={cy} cx={50} cy={cy} rx={24} ry={8} fill="#D9A04B" stroke="#B98236" strokeWidth={1.5} />
          ))}
          <Path d="M32 38c6 6 30 6 36 0v6c-2 4-6 4-8 0-4 5-14 5-18 0-3 4-8 4-10-1z" fill="#8E4A1E" />
          <Rect x={46} y={28} width={9} height={7} rx={1.5} fill="#F7E7A6" />
        </G>
      );
    case "pasta":
      return (
        <G>
          <Circle cx={50} cy={52} r={22} fill="#F1CF6A" />
          <Path d="M34 50c6-8 26-8 32 0M32 58c8-8 28-8 36 0M38 44c4-5 20-5 24 0" stroke="#D9AE3E" strokeWidth={2.5} fill="none" strokeLinecap="round" />
          <Circle cx={50} cy={48} r={10} fill="#C9432F" />
          <Path d="M46 38l4 4 4-4" stroke="#4F8A3C" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </G>
      );
    case "bread":
      return (
        <G>
          <Rect x={22} y={36} width={56} height={30} rx={14} fill="#C98B45" />
          <Path d="M34 44l6 8M46 42l6 8M58 44l6 8" stroke="#A86A2C" strokeWidth={3} strokeLinecap="round" />
          <Path d="M24 58c10 6 42 6 52 0" stroke="#B57A3A" strokeWidth={2} fill="none" />
        </G>
      );
    case "rice":
      return (
        <G>
          <Circle cx={50} cy={50} r={24} fill="#F6F1E4" stroke="#E2D7BE" strokeWidth={2} />
          {[[42, 44], [52, 40], [60, 48], [46, 56], [56, 58], [38, 52]].map(([cx, cy]) => (
            <Ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={3} ry={1.6} fill="#E5DCC4" />
          ))}
          <Circle cx={58} cy={50} r={5} fill="#E1A93B" />
          <Circle cx={44} cy={48} r={3} fill="#79A85B" />
        </G>
      );
    case "meat":
      return (
        <G>
          <Ellipse cx={46} cy={48} rx={18} ry={14} fill="#A2522D" />
          <Ellipse cx={44} cy={46} rx={12} ry={8} fill="#BF6B3C" />
          <Path d="M60 56l12 10" stroke="#F3E8D8" strokeWidth={5} strokeLinecap="round" />
          <Circle cx={74} cy={69} r={3.5} fill="#F3E8D8" />
          <Circle cx={71} cy={72} r={3.5} fill="#F3E8D8" />
          <Path d="M30 68l18-2" stroke="#4F8A3C" strokeWidth={3.5} strokeLinecap="round" />
        </G>
      );
    default:
      return (
        <G>
          <Circle cx={50} cy={50} r={16} fill="none" stroke="#B8C7C0" strokeWidth={2} />
          <Path d="M24 34v14a4 4 0 0 0 4 4v18M28 34v12M32 34v14a4 4 0 0 1-4 4" stroke="#8EA39A" strokeWidth={2} fill="none" strokeLinecap="round" />
          <Path d="M74 34c-5 4-5 14 0 18v18" stroke="#8EA39A" strokeWidth={2} fill="none" strokeLinecap="round" />
        </G>
      );
  }
}

/**
 * A recipe without a photo: a white plate with its dish on a soft coloured
 * background. Purely decorative, hidden from screen readers.
 */
export function RecipeIllustration({
  recipe,
  plate = 0.72,
  style,
}: {
  recipe: { name?: string | null; recipeCategory?: string | null; keywords?: string | null };
  /** Share of the shorter side taken by the plate. */
  plate?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { isDark } = useAppTheme();
  const art = recipeArt(recipe);
  const background = RECIPE_ART_BACKGROUND[art];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.fill, { backgroundColor: isDark ? `${background}33` : background }, style]}
    >
      <View style={[styles.plateBox, { width: `${plate * 100}%` }]}>
        <Svg width="100%" height="100%" viewBox="0 0 100 100">
          <Circle cx={50} cy={50} r={48} fill={isDark ? "#ECEAE4" : "#FFFFFF"} />
          <Circle cx={50} cy={50} r={40} fill="none" stroke="#000000" strokeOpacity={0.06} strokeWidth={1.5} />
          <Dish art={art} />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { alignItems: "center", justifyContent: "center", width: "100%", height: "100%" },
  plateBox: { aspectRatio: 1, maxHeight: "86%" },
});

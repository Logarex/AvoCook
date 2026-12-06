import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { useMainTabs } from "../features/preferences/mainTabs";
import type { RootStackParamList } from "../navigation/types";
import { StyleSheet, View } from "react-native";
import { spacing } from "../theme/colors";
import { SegmentedControl } from "./SegmentedControl";

/** "My recipes | Community" at the top of both screens while Community has no tab of its own. */
export function RecipesCommunitySwitch({ value }: { value: "mine" | "community" }) {
  const { t } = useTranslation();
  const { tabs } = useMainTabs();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  if (tabs.includes("community")) return null;
  return (
    <View style={styles.wrap}>
    <SegmentedControl<"mine" | "community">
      variant="native"
      value={value}
      options={[
        { value: "mine", label: t("tabs.myRecipes") },
        { value: "community", label: t("community.title") },
      ]}
      onChange={(next) => {
        if (next === value) return;
        if (next === "community") navigation.navigate("Community");
        else navigation.navigate("Recipes");
      }}
    />
    </View>
  );
}

// The list screens have no side padding of their own: line up with their header.
const styles = StyleSheet.create({ wrap: { paddingHorizontal: spacing.md } });

import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { useWindowDimensions } from "react-native";
import { PageSwipeGesture } from "../../components/PageSwipeGesture";
import { Screen } from "../../components/Screen";
import { ScreenHeader } from "../../components/ScreenHeader";
import { useNavigationContentInset } from "../../hooks/useNavigationContentInset";
import type { RootStackParamList } from "../../navigation/types";
import { CellarView } from "./CellarView";

type Props = NativeStackScreenProps<RootStackParamList, "Cellar">;

/** The cellar on its own tab (Settings › Appearance › Tabs). */
export function CellarScreen(_props: Props) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const inset = useNavigationContentInset(fontScale);
  return (
    <PageSwipeGesture tab="cellar">
      <Screen contentStyle={{ gap: 20, paddingBottom: inset }} header={<ScreenHeader title={t("cellar.title")} />}>
        <CellarView />
      </Screen>
    </PageSwipeGesture>
  );
}

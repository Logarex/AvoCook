import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MealPlanSyncControls } from "../screens/MealPlanSyncControls";
import { initialMealPlanState, type MealPlanState } from "../features/kitchen/mealPlanState";

const mocks = vi.hoisted(() => ({
  state: {} as MealPlanState, personal: { enabled: false, account: "first" }, connected: true,
  connect: vi.fn(async () => {}), setMode: vi.fn(async () => {}), personalMode: vi.fn(async () => {}), restore: vi.fn(async () => {}), open: vi.fn(async (_url: string) => {}),
}));
vi.mock("react-native", () => ({ View: "View", Pressable: "Pressable", Linking: { openURL: mocks.open }, StyleSheet: { create: (value: unknown) => value } }));
vi.mock("lucide-react-native", () => Object.fromEntries(["AlertCircle", "ChevronRight", "Cloud", "RefreshCw", "Smartphone", "Users"].map((name) => [name, name])));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("../theme/ThemeProvider", () => ({ useAppTheme: () => ({ colors: {} }) }));
vi.mock("../components/AppText", () => ({ AppText: "Text" }));
vi.mock("../components/AppSheet", () => ({ AppSheet: "Sheet" }));
vi.mock("../components/TextField", () => ({ TextField: "Field" }));
vi.mock("../components/PrimaryButton", () => ({ PrimaryButton: "Button" }));
vi.mock("../features/auth/AuthProvider", () => ({ useAuth: () => ({ getClient: () => ({}), isLocalMode: !mocks.connected, credentials: mocks.connected ? { serverUrl: "https://cloud.example/nextcloud" } : null }) }));
vi.mock("../features/recipes/RecipesProvider", () => ({ useRecipes: () => ({ recipes: [] }) }));
vi.mock("../features/kitchen/KitchenProvider", () => ({ useKitchen: () => ({ account: "first", ready: true, data: { meals: [] }, update: vi.fn() }) }));
vi.mock("../features/kitchen/useKitchenSync", () => ({ useKitchenSyncState: () => mocks.personal, setKitchenSyncEnabled: mocks.personalMode, syncKitchenNow: vi.fn() }));
vi.mock("../features/kitchen/useMealPlanSync", () => ({ useMealPlanState: () => mocks.state, connectSharedPlan: mocks.connect, setMealPlanMode: mocks.setMode, restorePreviousPlan: mocks.restore, hasPreviousMealPlan: async () => true, syncMealPlanNow: vi.fn() }));
let screen: ReactTestRenderer;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true); vi.clearAllMocks();
  mocks.connect.mockResolvedValue(undefined); mocks.connected = true;
  mocks.state = { ...initialMealPlanState, account: "first", loaded: true };
});
afterEach(async () => { await act(async () => screen?.unmount()); vi.unstubAllGlobals(); });
function node(label: string) { return screen.root.findAll((item) => typeof item.type === "string" && (item.props.label === label || item.props.accessibilityLabel === label))[0]; }
async function open() {
  await act(async () => { screen = create(React.createElement(MealPlanSyncControls)); });
  await act(async () => node("mealPlanSync.title").props.onPress());
}
it("offers all three modes without enabling sharing automatically", async () => {
  await open();
  expect(["local", "personal", "shared"].map((mode) => node(`mealPlanSync.${mode}`).props.accessibilityState.checked)).toEqual([true, false, false]);
  expect(mocks.connect).not.toHaveBeenCalled();
});
it("creates the chosen shared plan only after save", async () => {
  await open();
  await act(async () => node("mealPlanSync.shared").props.onPress());
  await act(async () => node("mealPlanSync.folder").props.onChangeText("Family plan"));
  await act(async () => node("mealPlanSync.create").props.onPress());
  expect(mocks.connect).not.toHaveBeenCalled();
  await act(async () => node("common.save").props.onPress());
  expect(mocks.connect).toHaveBeenCalledWith(expect.objectContaining({ account: "first" }), expect.any(Object), "Family plan", true, []);
  expect(screen.root.findAllByType("Sheet" as never)).toHaveLength(0);
});
it("keeps failed connection settings editable and does not close the sheet", async () => {
  mocks.connect.mockRejectedValue(new Error("No access"));
  await open(); await act(async () => node("mealPlanSync.shared").props.onPress());
  await act(async () => node("mealPlanSync.folder").props.onChangeText("Shared with me"));
  await act(async () => node("common.save").props.onPress());
  expect(node("mealPlanSync.folder").props.value).toBe("Shared with me");
  expect(screen.root.findAllByType("Sheet" as never)).toHaveLength(1);
  expect(node("common.save").props.disabled).toBe(false);
});
it("disables remote modes without a Nextcloud connection", async () => {
  mocks.connected = false; await open();
  expect(node("mealPlanSync.personal").props.disabled).toBe(true);
  expect(node("mealPlanSync.shared").props.disabled).toBe(true);
  expect(node("mealPlanSync.local").props.disabled).toBe(false);
});
it("opens access management on the connected server and encoded folder", async () => {
  mocks.state.config = { mode: "shared", folder: "Meals & plans" };
  await open(); await act(async () => node("mealPlanSync.manage").props.onPress());
  const url = new URL(mocks.open.mock.calls[0][0] as unknown as string);
  expect(url.origin).toBe("https://cloud.example");
  expect(url.pathname).toBe("/nextcloud/index.php/apps/files/");
  expect(url.searchParams.get("dir")).toBe("/Meals & plans");
});
it("can restore the previous plan even after switching to device-only mode", async () => {
  mocks.state.config = { mode: "local" }; await open();
  await act(async () => node("mealPlanSync.restore").props.onPress());
  expect(mocks.restore).toHaveBeenCalledWith(expect.objectContaining({ account: "first" }));
});

import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { WineEditorScreen } from "../screens/cellar/WineEditorScreen";
import { parseWineNumber } from "../screens/cellar/wineEditorNumbers";
const mocks = vi.hoisted(() => ({ add: vi.fn(), alert: vi.fn() }));
vi.mock("react-native", () => ({ Alert: { alert: mocks.alert }, View: "View", Pressable: "Pressable", StyleSheet: { create: (value: unknown) => value } }));
vi.mock("lucide-react-native", () => ({ RefreshCw: "Refresh" }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("../theme/ThemeProvider", () => ({ useAppTheme: () => ({ colors: {} }) }));
vi.mock("../features/cellar/useCellar", () => ({ useCellar: () => ({ wines: [], add: mocks.add }) }));
vi.mock("../components/AppText", () => ({ AppText: "Text" }));
vi.mock("../components/GlassPanel", () => ({ GlassPanel: "Panel" }));
vi.mock("../components/PrimaryButton", () => ({ PrimaryButton: "Button" }));
vi.mock("../components/Screen", () => ({ Screen: ({ children }: { children: React.ReactNode }) => React.createElement("Screen", null, children) }));
vi.mock("../components/ScreenHeader", () => ({ ScreenHeader: "Header" }));
vi.mock("../components/SegmentedControl", () => ({ SegmentedControl: "Segmented" }));
vi.mock("../components/TextField", () => ({ TextField: "Input" }));
let screen: ReactTestRenderer | undefined;
const navigation = { replace: vi.fn(), goBack: vi.fn() };
beforeEach(() => { vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true); vi.clearAllMocks(); mocks.add.mockResolvedValue(["wine-1"]); });
afterEach(async () => { await act(async () => screen?.unmount()); screen = undefined; vi.unstubAllGlobals(); });
async function render() {
  await act(async () => { screen = create(React.createElement(WineEditorScreen, { navigation, route: {} } as never)); });
  await change("cellar.name", "Chablis");
}
async function change(label: string, value: string) {
  await act(async () => screen!.root.find((node) => String(node.type) === "Input" && node.props.label === label).props.onChangeText(value));
}
function save() { return screen!.root.findAll((node) => String(node.type) === "Button").at(-1)!.props.onPress; }
it("saves a bottle only once when Save is pressed twice before completion", async () => {
  let finish!: (value: string[]) => void;
  mocks.add.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  await render();
  const press = save();
  await act(async () => { press(); press(); });
  expect(mocks.add).toHaveBeenCalledOnce();
  await act(async () => { finish(["wine-1"]); });
  expect(navigation.replace).toHaveBeenCalledWith("WineDetail", { id: "wine-1" });
});
it("rejects negative quantities instead of silently turning them positive", async () => {
  await render();
  await change("cellar.quantity", "-2");
  await act(async () => { await save()(); });
  expect(mocks.add).not.toHaveBeenCalled();
  expect(mocks.alert).toHaveBeenCalledWith("common.error", "cellar.invalidNumbers");
});
it("accepts decimal commas without losing the price", async () => {
  await render();
  await change("cellar.paidPerBottle", "22,50");
  await act(async () => { await save()(); });
  expect(mocks.add).toHaveBeenCalledWith([expect.objectContaining({ name: "Chablis", purchasePrice: 22.5, quantity: 1 })]);
});
it("does not reinterpret invalid numeric text as a different number", () => {
  expect(parseWineNumber("1 234,50")).toBe(1234.5);
  for (const value of ["-2", "abc", "1e3", "1.234,56", "Infinity", ""]) expect(parseWineNumber(value)).toBeUndefined();
});

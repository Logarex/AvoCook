import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SavedRecipesRecovery } from "../screens/SavedRecipesRecovery";

const mocks = vi.hoisted(() => ({
  list: vi.fn(), recover: vi.fn(), onRecovered: vi.fn(), busy: vi.fn(),
  afterDismiss: null as (() => void) | null,
}));
vi.mock("react-native", () => ({ View: "View", ActivityIndicator: "Spinner" }));
vi.mock("lucide-react-native", () => ({ ArchiveRestore: "ArchiveRestore" }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("../theme/ThemeProvider", () => ({ useAppTheme: () => ({ colors: {} }) }));
vi.mock("../components/AppText", () => ({ AppText: "Text" }));
vi.mock("../components/GlassPanel", () => ({ GlassPanel: "Panel" }));
vi.mock("../components/PrimaryButton", () => ({ PrimaryButton: "Button" }));
vi.mock("../components/AppSheet", () => ({
  AppSheet: "Sheet",
  useSheetActions: (close: () => void) => ({
    dismissThen: (action: () => void) => { mocks.afterDismiss = action; close(); },
    afterDismiss: () => { const action = mocks.afterDismiss; mocks.afterDismiss = null; action?.(); },
  }),
}));
vi.mock("../features/recipes/recipeRepository", () => ({
  listSavedNextcloudLibraries: mocks.list, recoverSavedNextcloudLibrary: mocks.recover,
}));

let screen: ReactTestRenderer;
const library = (username: string) => ({ accountKey: `account-${username}`, serverUrl: "https://cloud.example", username, recipeCount: 2 });
const buttons = (label: string) => screen.root.findAllByType("Button" as never).filter((node) => node.props.label === label);
async function open(disabled = false) {
  await act(async () => { screen = create(React.createElement(SavedRecipesRecovery, {
    disabled, onBusyChange: mocks.busy, onRecovered: mocks.onRecovered,
  })); });
  await act(async () => buttons("recipeRecovery.open")[0].props.onPress());
}
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks(); mocks.afterDismiss = null;
  mocks.list.mockResolvedValue([library("alice"), library("bob")]);
  mocks.recover.mockResolvedValue(undefined); mocks.onRecovered.mockResolvedValue(undefined);
});
afterEach(async () => { await act(async () => screen?.unmount()); vi.unstubAllGlobals(); });

it("requires an explicit account choice and waits for sheet dismissal before opening local mode", async () => {
  await open();
  expect(mocks.recover).not.toHaveBeenCalled();
  expect(buttons("recipeRecovery.copy")).toHaveLength(2);
  await act(async () => buttons("recipeRecovery.copy")[1].props.onPress());
  expect(mocks.recover).toHaveBeenCalledExactlyOnceWith("account-bob");
  expect(mocks.onRecovered).not.toHaveBeenCalled();
  await act(async () => screen.root.findByType("Sheet" as never).props.onDismiss());
  expect(mocks.onRecovered).toHaveBeenCalledOnce();
  expect(mocks.busy).toHaveBeenLastCalledWith(false);
});

it("keeps recovery open on failure and does not change library mode", async () => {
  mocks.recover.mockRejectedValueOnce(new Error("Disk unavailable"));
  await open();
  await act(async () => buttons("recipeRecovery.copy")[0].props.onPress());
  expect(screen.root.findByType("Sheet" as never).props.visible).toBe(true);
  expect(screen.root.findAllByType("Text" as never).some((node) => node.props.children === "recipeRecovery.failed")).toBe(true);
  expect(mocks.onRecovered).not.toHaveBeenCalled();
  expect(buttons("recipeRecovery.copy")[0].props.disabled).toBe(false);
});

it("prevents repeated recovery taps and keeps other sign-in actions busy until completion", async () => {
  let finish!: () => void;
  mocks.recover.mockImplementationOnce(() => new Promise<void>((resolve) => { finish = resolve; }));
  await open();
  const copy = buttons("recipeRecovery.copy")[0].props.onPress;
  await act(async () => { copy(); copy(); });
  expect(mocks.recover).toHaveBeenCalledOnce();
  expect(buttons("recipeRecovery.copy")[0].props.disabled).toBe(true);
  expect(mocks.busy).toHaveBeenLastCalledWith(true);
  await act(async () => finish());
  expect(mocks.busy).toHaveBeenLastCalledWith(true);
  await act(async () => screen.root.findByType("Sheet" as never).props.onDismiss());
  expect(mocks.busy).toHaveBeenLastCalledWith(false);
});

it("explains when there is no saved library on the device", async () => {
  mocks.list.mockResolvedValueOnce([]);
  await open();
  expect(buttons("recipeRecovery.copy")).toHaveLength(0);
  expect(screen.root.findAllByType("Text" as never).some((node) => node.props.children === "recipeRecovery.empty")).toBe(true);
});

it("shows a discovery error instead of claiming no recipes were found", async () => {
  mocks.list.mockRejectedValueOnce(new Error("Unreadable registry"));
  await open();
  const texts = screen.root.findAllByType("Text" as never).map((node) => node.props.children);
  expect(texts).toContain("recipeRecovery.failed");
  expect(texts).not.toContain("recipeRecovery.empty");
});

it("does not start recovery while another sign-in action is running", async () => {
  await open(true);
  expect(mocks.list).not.toHaveBeenCalled();
  expect(buttons("recipeRecovery.open")[0].props.disabled).toBe(true);
});

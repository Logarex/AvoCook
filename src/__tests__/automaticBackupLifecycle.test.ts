import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useAutomaticBackup } from "../features/kitchen/useAutomaticBackup";
import { emptyKitchen, emptyJournal, type KitchenData } from "../features/kitchen/kitchen";

const mocks = vi.hoisted(() => ({
  recipes: { recipes: [], customCategories: [], favoriteCategories: [], loading: false },
  status: vi.fn(), write: vi.fn(), enabled: vi.fn(), serialize: vi.fn()
}));
vi.mock("react-native", () => ({ AppState: { addEventListener: () => ({ remove() {} }) } }));
vi.mock("../features/recipes/RecipesProvider", () => ({ useRecipes: () => mocks.recipes }));
vi.mock("../features/recipes/recipeBackup", () => ({ createRecipeBackup: mocks.serialize }));
vi.mock("../features/kitchen/autoBackup", () => ({
  autoBackupDue: () => true, isAutoBackupEnabled: mocks.enabled, loadAutoBackupStatus: mocks.status, writeAutoBackup: mocks.write
}));
let screen: ReactTestRenderer | undefined;
function Probe({ account = "local", data }: { account?: string; data: KitchenData }) { useAutomaticBackup(account, true, data); return null; }
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks();
  mocks.enabled.mockResolvedValue(true);
  mocks.status.mockResolvedValue({ lastSuccess: null });
  mocks.serialize.mockResolvedValue({ backup: { recipes: [] } });
});
afterEach(async () => {
  await act(async () => screen?.unmount());
  screen = undefined;
  vi.unstubAllGlobals();
});
it("backs up journals even when there are no recipes, meals or stock", async () => {
  const data = { ...emptyKitchen(), journals: { saved: { ...emptyJournal(), notes: "Keep this memory" } } };
  await act(async () => { screen = create(React.createElement(Probe, { data })); });
  expect(mocks.write).toHaveBeenCalledWith("local", expect.stringContaining("Keep this memory"));
});
it("starts a backup when the first content is added after an empty launch", async () => {
  await act(async () => { screen = create(React.createElement(Probe, { data: emptyKitchen() })); });
  expect(mocks.write).not.toHaveBeenCalled();
  await act(async () => { screen!.update(React.createElement(Probe, { data: {
    ...emptyKitchen(), journals: { saved: emptyJournal() }
  } })); });
  expect(mocks.write).toHaveBeenCalledTimes(1);
});
it("does not skip the new account's backup while the previous account is loading", async () => {
  let finish!: (value: { lastSuccess: null }) => void;
  mocks.status.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  const data = { ...emptyKitchen(), journals: { saved: emptyJournal() } };
  await act(async () => { screen = create(React.createElement(Probe, { account: "first", data })); });
  await act(async () => { screen!.update(React.createElement(Probe, { account: "second", data })); });
  expect(mocks.write).toHaveBeenCalledWith("second", expect.any(String));
  await act(async () => { finish({ lastSuccess: null }); });
  expect(mocks.write).toHaveBeenCalledTimes(1);
});

import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { RecipesProvider, useRecipes } from "../features/recipes/RecipesProvider";
import { normalizeRecipe } from "../features/recipes/types";

const mocks = vi.hoisted(() => ({
  credentials: {}, getItem: vi.fn(), account: "local", local: true, initialise: vi.fn(), sync: vi.fn(),
  getClient: vi.fn(), watch: vi.fn(() => () => {}),
}));
vi.mock("react-native", () => ({ Alert: {}, AppState: { addEventListener: () => ({ remove() {} }) } }));
vi.mock("@react-native-async-storage/async-storage", () => ({ default: { getItem: mocks.getItem, setItem: vi.fn(async () => {}) } }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("../components/LongActionToast", () => ({ useLongActionToast: () => ({ watchLongAction: mocks.watch }) }));
vi.mock("../features/auth/AuthProvider", () => ({ useAuth: () => ({
  hydrated: true, isLocalMode: mocks.local, credentials: mocks.local ? null : mocks.credentials, getClient: mocks.getClient,
}) }));
vi.mock("../features/preferences/PreferencesProvider", () => ({ usePreferences: () => ({ hydrated: true, keepRecipesLocal: true, recipeAutoRefresh: "off" }) }));
vi.mock("../features/recipes/recipeRepository", () => ({ RecipeSyncError: class extends Error {}, createRecipeRepository: () => ({
  initialiseRecipeStore: mocks.initialise, syncRecipes: mocks.sync,
}) }));
vi.mock("../features/recipes/categoryStore", () => ({ loadCustomCategories: vi.fn(async () => []), loadFavoriteCategories: vi.fn(async () => []) }));
vi.mock("../features/recipes/recipeBackup", () => ({}));
let screen: ReactTestRenderer | undefined;
let state: ReturnType<typeof useRecipes>;
function Probe() {
  const current = useRecipes();
  React.useEffect(() => { state = current; });
  return null;
}
const render = () => React.createElement(RecipesProvider, null, React.createElement(Probe));
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks();
  mocks.getItem.mockResolvedValue("true");
  mocks.sync.mockResolvedValue([]);
  mocks.local = true;
  mocks.account = "local";
  mocks.getClient.mockImplementation(() => mocks.local ? null : { getAccountKey: () => mocks.account, setImageFolder() {} });
});
afterEach(async () => { await act(async () => screen?.unmount()); screen = undefined; vi.unstubAllGlobals(); });

it("waits for the local recipes before declaring startup hydrated and keeps readiness during reload", async () => {
  let finish!: (value: unknown) => void;
  mocks.initialise.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  await act(async () => { screen = create(render()); });
  expect(state.hydrated).toBe(false);
  const recipes = [normalizeRecipe({ id: "1", name: "Soup" })];
  await act(async () => { finish(recipes); });
  expect(state.hydrated).toBe(true);
  expect(state.recipes).toEqual(recipes);
  mocks.initialise.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  let reload!: Promise<void>;
  await act(async () => { reload = state.reloadLocal(); });
  expect(state.hydrated).toBe(true);
  expect(state.recipes).toEqual(recipes);
  await act(async () => { finish(recipes); await reload; });
});

it("finishes startup with a visible error when local storage fails", async () => {
  mocks.initialise.mockRejectedValueOnce(new Error("Storage unavailable"));
  await act(async () => { screen = create(render()); });
  expect(state.hydrated).toBe(true);
  expect(state.loading).toBe(false);
  expect(state.lastError).toBe("Storage unavailable");
});

it("does not expose the previous account's recipes while the new account loads", async () => {
  mocks.local = false;
  mocks.account = "first";
  mocks.initialise.mockResolvedValueOnce([normalizeRecipe({ id: "1", name: "Private recipe" })]);
  await act(async () => { screen = create(render()); });
  expect(state.recipes).toHaveLength(1);
  mocks.account = "second";
  let finish!: (value: unknown) => void;
  mocks.initialise.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  await act(async () => { screen!.update(render()); });
  expect(state.recipes).toHaveLength(0);
  expect(state.hydrated).toBe(false);
  await act(async () => { finish([]); });
  expect(state.hydrated).toBe(true);
});


it("performs the first manual-mode sync separately for each Nextcloud account", async () => {
  mocks.local = false;
  mocks.account = "first";
  mocks.initialise.mockResolvedValue([]);
  mocks.getItem.mockImplementation(async (key: string) => key.endsWith(":first") ? "true" : null);
  await act(async () => { screen = create(render()); });
  expect(mocks.sync).not.toHaveBeenCalled();
  mocks.account = "second";
  await act(async () => { screen!.update(render()); });
  expect(mocks.sync).toHaveBeenCalledOnce();
  expect(mocks.getItem).toHaveBeenCalledWith("recipes.firstSyncCompleted:second");
});

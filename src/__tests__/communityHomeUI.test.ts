import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CommunityHomeIntro } from "../screens/recipeList/CommunityHomeIntro";
import { CommunityHomeSettings } from "../screens/settings/CommunityHomeSettings";
import { FavoriteCategoryBar } from "../screens/recipeList/FavoriteCategoryBar";
import { createRecipeSearchIndex, searchRecipeIndex } from "../screens/recipeList/recipeListHelpers";
import { createEmptyRecipe } from "../features/recipes/types";
const mocks = vi.hoisted(() => ({ save: vi.fn(async (_value: boolean) => {}), value: null as boolean | null }));
vi.mock("../features/preferences/PreferencesProvider", () => ({ usePreferences: () => ({ hydrated: true, communityHomeSuggestions: mocks.value, setCommunityHomeSuggestions: mocks.save }) }));
vi.mock("react-native", () => ({ View: "View", ScrollView: "Scroll", Pressable: "Pressable", Switch: "Switch", StyleSheet: { create: (value: unknown) => value, hairlineWidth: 1 } }));
vi.mock("expo-image", () => ({ Image: "Image" }));
vi.mock("lucide-react-native", () => ({ Star: "Star", Check: "Check" }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("../theme/ThemeProvider", () => ({ useAppTheme: () => ({ colors: {} }) }));
vi.mock("../components/AppSheet", () => ({ AppSheet: "Sheet" }));
vi.mock("../components/PrimaryButton", () => ({ PrimaryButton: "Button" }));
vi.mock("../components/AppText", () => ({ AppText: "Text" }));
vi.mock("../features/recipes/recipeSharing", () => ({}));
let screen: ReactTestRenderer;
beforeEach(() => { vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true); mocks.save.mockReset().mockResolvedValue(undefined); mocks.value = null; });
afterEach(async () => { await act(async () => screen?.unmount()); vi.unstubAllGlobals(); });
const button = (label: string) => screen.root.findAll((node) => String(node.type) === "Button" && node.props.label === label)[0];
it.each([true, false])("saves the community choice %s with equally visible buttons", async (enabled) => {
  await act(async () => { screen = create(React.createElement(CommunityHomeIntro)); });
  expect(button("communityHome.accept").props.variant).toBe("secondary");
  expect(button("communityHome.decline").props.variant).toBe("secondary");
  await act(async () => button(enabled ? "communityHome.accept" : "communityHome.decline").props.onPress());
  expect(mocks.save).toHaveBeenCalledWith(enabled);
});
it("keeps a failed choice retryable and prevents duplicate writes", async () => {
  let fail!: (reason: Error) => void;
  mocks.save.mockImplementationOnce(() => new Promise((_resolve, reject) => { fail = reject; }));
  await act(async () => { screen = create(React.createElement(CommunityHomeIntro)); });
  await act(async () => { button("communityHome.accept").props.onPress(); button("communityHome.decline").props.onPress(); });
  expect(mocks.save).toHaveBeenCalledTimes(1);
  expect(button("communityHome.accept").props.disabled).toBe(true);
  await act(async () => fail(new Error("Disk unavailable")));
  expect(JSON.stringify(screen.toJSON())).toContain("communityHome.saveFailed");
  expect(button("communityHome.decline").props.disabled).toBe(false);
});
it("treats closing the intro as declining suggestions", async () => {
  await act(async () => { screen = create(React.createElement(CommunityHomeIntro)); });
  await act(async () => screen.root.findByType("Sheet" as never).props.onClose());
  expect(mocks.save).toHaveBeenCalledWith(false);
});
it("can still close the optional introduction when preferences cannot be saved", async () => {
  mocks.save.mockRejectedValue(new Error("Disk unavailable"));
  await act(async () => { screen = create(React.createElement(CommunityHomeIntro)); });
  await act(async () => screen.root.findByType("Sheet" as never).props.onClose());
  expect(mocks.save).toHaveBeenCalledWith(false);
  expect(screen.toJSON()).toBeNull();
});
it("offers a later preference change and an explicit community entry", async () => {
  mocks.value = false; const open = vi.fn();
  await act(async () => { screen = create(React.createElement(CommunityHomeSettings, { onOpen: open })); });
  expect(screen.root.findByType("Switch" as never).props.value).toBe(false);
  await act(async () => screen.root.findByType("Switch" as never).props.onValueChange(true));
  expect(mocks.save).toHaveBeenCalledWith(true);
  await act(async () => button("communityHome.open").props.onPress()); expect(open).toHaveBeenCalledOnce();
});
it("filters from a favourite category and returns to all recipes", async () => {
  const recipes = [{ ...createEmptyRecipe(), id: "cake", name: "Cake", recipeCategory: "Desserts" }, { ...createEmptyRecipe(), id: "soup", name: "Soup", recipeCategory: "Quick" }];
  const options = [{ id: null, label: "All", count: 2 }, { id: "Desserts", label: "Desserts", count: 1 }, { id: "Quick", label: "Quick", count: 1 }];
  const select = vi.fn();
  await act(async () => { screen = create(React.createElement(FavoriteCategoryBar, { options, favorites: ["Desserts"], selected: null, onSelect: select })); });
  const chip = (label: string) => screen.root.findAll((node) => String(node.type) === "Pressable" && node.props.accessibilityLabel === label)[0];
  expect(screen.root.findAllByType("Pressable" as never)).toHaveLength(2);
  await act(async () => chip("Desserts, 1").props.onPress());
  expect(searchRecipeIndex(createRecipeSearchIndex(recipes), "", select.mock.calls.at(-1)![0]).map((recipe) => recipe.id)).toEqual(["cake"]);
  await act(async () => chip("All, 2").props.onPress());
  expect(searchRecipeIndex(createRecipeSearchIndex(recipes), "", select.mock.calls.at(-1)![0])).toHaveLength(2);
});
it("does not leave an empty category bar when there are no favourites", async () => {
  await act(async () => { screen = create(React.createElement(FavoriteCategoryBar, { options: [], favorites: ["Removed"], selected: null, onSelect: vi.fn() })); });
  expect(screen.toJSON()).toBeNull();
});

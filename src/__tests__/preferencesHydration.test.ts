import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PreferencesProvider, usePreferences } from "../features/preferences/PreferencesProvider";

const mocks = vi.hoisted(() => ({ getItem: vi.fn(), secureRead: vi.fn(), changeLanguage: vi.fn() }));
vi.mock("../features/storage/reinstallStorage", () => ({ reinstallStorage: { getItem: mocks.getItem } }));
vi.mock("expo-secure-store", () => ({ getItemAsync: mocks.secureRead }));
vi.mock("../i18n", () => ({ default: { language: "fr", changeLanguage: mocks.changeLanguage } }));
vi.mock("../features/import/photoRecipeImport", () => ({ LLM_PROVIDERS: [{ id: "openai", baseUrl: "https://api.openai.com/v1" }] }));
let state: ReturnType<typeof usePreferences>;
let screen: ReactTestRenderer | undefined;
function Probe() {
  const current = usePreferences();
  React.useEffect(() => { state = current; });
  return null;
}
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  mocks.getItem.mockReset().mockResolvedValue(null);
  mocks.secureRead.mockReset().mockResolvedValue(null);
});
afterEach(async () => {
  await act(async () => screen?.unmount());
  vi.unstubAllGlobals();
});
it("restores independent settings even when a keychain read fails", async () => {
  mocks.secureRead.mockRejectedValue(new Error("Key unavailable"));
  mocks.getItem.mockImplementation(async (key: string) => {
    if (key === "preferences.keepRecipesLocal") return "false";
    if (key === "preferences.enableShoppingNotifications") return "false";
    if (key === "preferences.llm.provider") return "removed-provider";
    return null;
  });
  await act(async () => { screen = create(React.createElement(PreferencesProvider, null, React.createElement(Probe))); });
  expect(state).toMatchObject({ hydrated: true, keepRecipesLocal: false, enableShoppingNotifications: false,
    llmSettings: { providerId: "openai", apiKey: "", baseUrl: "https://api.openai.com/v1" } });
});

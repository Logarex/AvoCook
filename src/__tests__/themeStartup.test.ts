import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AppThemeProvider, useAppTheme } from "../theme/ThemeProvider";
import { themeColors } from "../theme/colors";

const mocks = vi.hoisted(() => ({ getItem: vi.fn(), setItem: vi.fn(), scheme: "light" }));
vi.mock("../features/storage/reinstallStorage", () => ({ reinstallStorage: mocks }));
vi.mock("react-native", () => ({ useColorScheme: () => mocks.scheme }));
vi.mock("@react-navigation/native", () => ({
  DarkTheme: { colors: {}, dark: true }, DefaultTheme: { colors: {}, dark: false }
}));
let screen: ReactTestRenderer | undefined;
const renders: ReturnType<typeof useAppTheme>[] = [];
function Probe() { renders.push(useAppTheme()); return null; }
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  mocks.getItem.mockReset();
  renders.length = 0;
});
afterEach(async () => {
  await act(async () => screen?.unmount());
  screen = undefined;
  vi.unstubAllGlobals();
});

it("renders its first screen only after both theme settings are restored", async () => {
  let restorePalette!: (value: string) => void;
  mocks.getItem.mockImplementation((key: string) => key === "preferences.theme"
    ? Promise.resolve("dark") : new Promise<string>((resolve) => { restorePalette = resolve; }));
  await act(async () => { screen = create(React.createElement(AppThemeProvider, null, React.createElement(Probe))); });
  expect(renders).toHaveLength(0);
  await act(async () => { restorePalette("bordeaux"); });
  expect(renders[0]).toMatchObject({ isDark: true, mode: "dark", palette: "bordeaux", colors: themeColors(true, "bordeaux") });
});

it("keeps a valid palette when the mode cannot be read and still finishes startup", async () => {
  mocks.getItem.mockImplementation(async (key: string) => {
    if (key === "preferences.theme") throw new Error("Unavailable");
    return "ocean";
  });
  await act(async () => { screen = create(React.createElement(AppThemeProvider, null, React.createElement(Probe))); });
  expect(renders[0]).toMatchObject({ mode: "system", palette: "ocean", isDark: false });
});

it("uses defaults when saved values are invalid", async () => {
  mocks.getItem.mockResolvedValue("unknown");
  await act(async () => { screen = create(React.createElement(AppThemeProvider, null, React.createElement(Probe))); });
  expect(renders[0]).toMatchObject({ mode: "system", palette: "avocado" });
});

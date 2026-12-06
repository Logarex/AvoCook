import { reinstallStorage } from "../features/storage/reinstallStorage";
import {
  DarkTheme,
  DefaultTheme,
  type Theme as NavigationTheme
} from "@react-navigation/native";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";
import { useColorScheme } from "react-native";
import { isPaletteId, themeColors, type AppColorScheme, type PaletteId } from "./colors";

export type ThemeMode = "system" | "light" | "dark";

type AppThemeContextValue = {
  colors: AppColorScheme;
  isDark: boolean;
  mode: ThemeMode;
  palette: PaletteId;
  navTheme: NavigationTheme;
  setMode: (mode: ThemeMode) => Promise<void>;
  setPalette: (palette: PaletteId) => Promise<void>;
};

const STORAGE_KEY = "preferences.theme";
const PALETTE_KEY = "preferences.palette";

const AppThemeContext = createContext<AppThemeContextValue | undefined>(
  undefined
);

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [hydrated, setHydrated] = useState(false);
  const [mode, setModeState] = useState<ThemeMode>("system");
  const [palette, setPaletteState] = useState<PaletteId>("avocado");
  const resolvedScheme = mode === "system" ? systemScheme ?? "light" : mode;
  const isDark = resolvedScheme === "dark";
  const colors = useMemo(() => themeColors(isDark, palette), [isDark, palette]);

  useEffect(() => {
    let active = true;
    void Promise.allSettled([
      reinstallStorage.getItem(STORAGE_KEY),
      reinstallStorage.getItem(PALETTE_KEY)
    ]).then(([theme, palette]) => {
      if (!active) return;
      if (theme.status === "fulfilled" &&
          (theme.value === "system" || theme.value === "light" || theme.value === "dark")) {
        setModeState(theme.value);
      }
      if (palette.status === "fulfilled" && isPaletteId(palette.value)) {
        setPaletteState(palette.value);
      }
      for (const result of [theme, palette]) {
        if (result.status === "rejected") console.warn("preferences", "Could not restore theme", result.reason);
      }
      setHydrated(true);
    });
    return () => { active = false; };
  }, []);

  const setPalette = useCallback(async (next: PaletteId) => {
    setPaletteState(next);
    await reinstallStorage.setItem(PALETTE_KEY, next);
  }, []);

  const setMode = useCallback(async (nextMode: ThemeMode) => {
    setModeState(nextMode);
    await reinstallStorage.setItem(STORAGE_KEY, nextMode);
  }, []);

  const navTheme = useMemo<NavigationTheme>(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      dark: isDark,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.backgroundElevated,
        text: colors.text,
        border: colors.border,
        notification: colors.secondary
      }
    };
  }, [colors, isDark]);

  const value = useMemo(
    () => ({ colors, isDark, mode, palette, navTheme, setMode, setPalette }),
    [colors, isDark, mode, palette, navTheme, setMode, setPalette]
  );

  return (
    <AppThemeContext.Provider value={value}>
      {hydrated ? children : null}
    </AppThemeContext.Provider>
  );
}

export function useAppTheme() {
  const value = useContext(AppThemeContext);
  if (!value) {
    throw new Error("useAppTheme must be used inside AppThemeProvider");
  }
  return value;
}

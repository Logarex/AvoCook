export type AppColorScheme = {
  background: string;
  backgroundElevated: string;
  text: string;
  textMuted: string;
  textInverted: string;
  border: string;
  primary: string;
  primaryStrong: string;
  secondary: string;
  accent: string;
  danger: string;
  success: string;
  warning: string;
  rating: string;
  surfaceGlass: string;
  surfaceGlassStrong: string;
  chip: string;
  input: string;
  shadow: string;
};

export const lightColors: AppColorScheme = {
  background: "#F2F2F7",
  backgroundElevated: "#FFFFFF",
  text: "#1C1C1E",
  textMuted: "#636366",
  textInverted: "#FFFFFF",
  border: "rgba(60, 60, 67, 0.12)",
  primary: "#2F6F64",
  primaryStrong: "#164C45",
  secondary: "#C15C3B",
  accent: "#E5B85E",
  danger: "#B93939",
  success: "#2D7D4F",
  warning: "#9A5518",
  rating: "#A36A00",
  surfaceGlass: "rgba(255, 255, 255, 0.72)",
  surfaceGlassStrong: "rgba(255, 255, 255, 0.9)",
  chip: "rgba(47, 111, 100, 0.1)",
  input: "rgba(255, 255, 255, 0.88)",
  shadow: "rgba(0, 0, 0, 0.12)",
};

export const darkColors: AppColorScheme = {
  background: "#000000",
  backgroundElevated: "#1C1C1E",
  text: "#F2F2F7",
  textMuted: "#AEAEB2",
  textInverted: "#101412",
  border: "rgba(235, 235, 245, 0.16)",
  primary: "#83CFC1",
  primaryStrong: "#B6EFE4",
  secondary: "#F09871",
  accent: "#F0C977",
  danger: "#F07B7B",
  success: "#78D39A",
  warning: "#F4AE61",
  rating: "#F0C977",
  surfaceGlass: "rgba(28, 28, 30, 0.65)",
  surfaceGlassStrong: "rgba(44, 44, 46, 0.88)",
  chip: "rgba(131, 207, 193, 0.14)",
  input: "rgba(44, 44, 46, 0.96)",
  shadow: "rgba(0, 0, 0, 0.38)",
};

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radius = {
  sm: 12,
  md: 18,
  lg: 26,
  pill: 999,
};

/** Accent palettes the person can pick in Settings › Appearance. Avocado is the original look. */
export const PALETTES = ["avocado", "bordeaux", "ocean", "terracotta", "graphite"] as const;
export type PaletteId = (typeof PALETTES)[number];
type PaletteColors = Pick<AppColorScheme, "primary" | "primaryStrong" | "chip"> & Partial<Pick<AppColorScheme, "background" | "backgroundElevated">>;

export const paletteColors: Record<PaletteId, { light: PaletteColors; dark: PaletteColors }> = {
  avocado: {
    light: { primary: lightColors.primary, primaryStrong: lightColors.primaryStrong, chip: lightColors.chip, background: "#E9F0EC" },
    dark: { primary: darkColors.primary, primaryStrong: darkColors.primaryStrong, chip: "rgba(131, 207, 193, 0.2)", background: "#0F1A16", backgroundElevated: "#1A2723" },
  },
  bordeaux: {
    light: { primary: "#8A2C3F", primaryStrong: "#5E1626", chip: "rgba(138, 44, 63, 0.1)", background: "#F4EAED" },
    dark: { primary: "#E8A3B2", primaryStrong: "#F6CFD8", chip: "rgba(232, 163, 178, 0.2)", background: "#1C0F13", backgroundElevated: "#2B1B20" },
  },
  ocean: {
    light: { primary: "#1F5F7A", primaryStrong: "#123F52", chip: "rgba(31, 95, 122, 0.1)", background: "#E7EFF3" },
    dark: { primary: "#8CC7DE", primaryStrong: "#C2E4F1", chip: "rgba(140, 199, 222, 0.2)", background: "#0D1820", backgroundElevated: "#17252F" },
  },
  terracotta: {
    light: { primary: "#A4472B", primaryStrong: "#6E2C18", chip: "rgba(164, 71, 43, 0.1)", background: "#F6EDE8" },
    dark: { primary: "#F0A68A", primaryStrong: "#F8D0C0", chip: "rgba(240, 166, 138, 0.2)", background: "#1D120D", backgroundElevated: "#2D1F19" },
  },
  graphite: {
    light: { primary: "#3A3A3C", primaryStrong: "#1C1C1E", chip: "rgba(60, 60, 67, 0.1)", background: "#EFEFF2" },
    dark: { primary: "#D1D1D6", primaryStrong: "#F2F2F7", chip: "rgba(209, 209, 214, 0.18)", background: "#0E0E10", backgroundElevated: "#1F1F22" },
  },
};

export const isPaletteId = (value: unknown): value is PaletteId =>
  typeof value === "string" && (PALETTES as readonly string[]).includes(value);

const translucent = (hex: string, alpha: number) => {
  const value = parseInt(hex.slice(1), 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
};

export function themeColors(isDark: boolean, palette: PaletteId): AppColorScheme {
  const base = isDark ? darkColors : lightColors;
  const tones = paletteColors[palette][isDark ? "dark" : "light"];
  // In the dark, glass surfaces take the palette's card colour instead of a neutral grey.
  const glass = isDark && tones.backgroundElevated
    ? { surfaceGlass: translucent(tones.backgroundElevated, 0.72), surfaceGlassStrong: translucent(tones.backgroundElevated, 0.92) }
    : {};
  return { ...base, ...glass, ...tones };
}

/** Wine colours stay the same whatever the palette, so a red always looks red. */
export const wineSwatches = {
  red: "#6E1A2B",
  white: "#D8C46F",
  rose: "#E39A96",
  sparkling: "#E6D9A6",
  sweet: "#D49A2E",
  fortified: "#8B4A2B",
} as const;

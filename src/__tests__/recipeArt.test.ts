import { describe, expect, it, vi } from "vitest";

vi.mock("../components/AppText", () => ({ AppText: "Text" }));
vi.mock("../components/GlassSurface", () => ({ GlassSurface: "Glass" }));
vi.mock("expo-image", () => ({ Image: "Image" }));
vi.mock("@react-navigation/native", () => ({ useNavigation: () => ({ navigate: vi.fn() }) }));
vi.mock("../features/community/communityBlocks", () => ({ useBlockedAuthors: () => [], withoutBlockedAuthors: (list: unknown[]) => list }));
vi.mock("../features/community/communityCache", () => ({}));
vi.mock("../features/community/communityClient", () => ({ isRemoteUrl: () => false }));
vi.mock("../theme/ThemeProvider", () => ({ useAppTheme: () => ({ colors: {}, isDark: false }) }));
vi.mock("react-native", () => ({ View: "View", Pressable: "Pressable", ScrollView: "Scroll", StyleSheet: { create: (value: unknown) => value, hairlineWidth: 1 } }));
vi.mock("react-native-svg", () => ({ default: "Svg", Circle: "Circle", Ellipse: "Ellipse", G: "G", Path: "Path", Rect: "Rect" }));

import { recipeArt, RECIPE_ART_BACKGROUND } from "../features/recipes/recipeArt";
import { pickWeekRecipes } from "../components/CommunityWeekStrip";
import type { CommunityRecipe } from "../features/community/communityClient";

describe("recipe illustrations", () => {
  it.each([
    ["Saumon au four", "fish"],
    ["Velouté de potimarron", "soup"],
    ["Salade d’automne", "salad"],
    ["Gratin de courgettes", "gratin"],
    ["Fondant au chocolat", "dessert"],
    ["Pancakes moelleux", "pancakes"],
    ["Pâtes tomate basilic", "pasta"],
    ["Banana bread", "bread"],
    ["Risotto aux champignons", "rice"],
    ["Poulet rôti", "meat"],
    ["Schwäbischer Kartoffelsalat", "salad"],
    ["Zuppa di lenticchie", "soup"],
    ["Mystery dish", "plate"],
  ])("draws %s as %s", (name, art) => {
    expect(recipeArt({ name })).toBe(art);
  });

  it("falls back on the category, then the keywords", () => {
    expect(recipeArt({ name: "Grand-mère", recipeCategory: "Desserts" })).toBe("dessert");
    expect(recipeArt({ name: "Le classique", recipeCategory: "", keywords: "pasta, quick" })).toBe("pasta");
  });

  it("has a background for every dish", () => {
    for (const art of ["fish", "soup", "salad", "gratin", "dessert", "pancakes", "pasta", "bread", "rice", "meat", "plate"] as const) {
      expect(RECIPE_ART_BACKGROUND[art]).toMatch(/^#[0-9A-F]{6}$/);
    }
  });
});

describe("community strip", () => {
  const now = Date.parse("2026-11-29T12:00:00Z");
  const recipe = (id: string, daysAgo: number) => ({ id, createdAt: new Date(now - daysAgo * 86_400_000).toISOString() }) as CommunityRecipe;

  it("shows this week's recipes when there are enough", () => {
    expect(pickWeekRecipes([recipe("a", 1), recipe("b", 3), recipe("c", 6), recipe("d", 20)], now).map((row) => row.id)).toEqual(["a", "b", "c"]);
  });

  it("falls back on the newest ones in a quiet week, and keeps the strip short", () => {
    expect(pickWeekRecipes([recipe("a", 2), recipe("b", 30), recipe("c", 40)], now).map((row) => row.id)).toEqual(["a", "b", "c"]);
    expect(pickWeekRecipes(Array.from({ length: 20 }, (_, index) => recipe(String(index), 1)), now)).toHaveLength(8);
  });
});

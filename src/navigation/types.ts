import type { FoodProduct } from "../features/kitchen/foodProducts";
import type { Recipe } from "../features/recipes/types";
import type { CellarImportMode, WineDraft } from "../features/cellar/types";

export type SettingsSection =
  | "appearance"
  | "account"
  | "shopping"
  | "stores"
  | "backup"
  | "advanced"
  | "assistant"
  | "maintenance"
  | "about";

export type KitchenSection =
  | "today"
  | "planner"
  | "stock"
  | "tonight"
  | "batch"
  | "history"
  | "converter"
  | "seasonal"
  | "substitutions"
  | "book"
  | "profiles"
  | "menus"
  | "backup"
  | "cellar";

export type RootStackParamList = {
  Tour: undefined;
  Update: undefined;
  Login:
    | {
        showNextcloud?: boolean;
      }
    | undefined;
  Recipes:
    | {
        tabTransition?: "slide_from_left" | "slide_from_right";
      }
    | undefined;
  Kitchen:
    | {
        section?: KitchenSection;
        ingredients?: string;
        product?: FoodProduct;
        recipeId?: string;
        tabTransition?: "slide_from_left" | "slide_from_right";
      }
    | undefined;
  Planning: {
    section?: "today" | "planner" | "tonight" | "history";
    ingredients?: string;
    recipeId?: string;
    tabTransition?: "slide_from_left" | "slide_from_right";
  } | undefined;
  Cooking: { id: string; servings?: number };
  RecipeJournal: { id: string };
  FridgeRecipe: { ingredients?: string } | undefined;
  RecipeDetail: {
    id: string;
  };
  RecipeEditor: {
    id?: string;
    category?: string;
    draft?: Recipe;
  };
  ImportRecipe:
    | {
        url?: string;
        fileUri?: string;
      }
    | undefined;
  ShoppingList:
    | {
        tabTransition?: "slide_from_left" | "slide_from_right";
      }
    | undefined;
  Community:
    | {
        tabTransition?: "slide_from_left" | "slide_from_right";
      }
    | undefined;
  CommunityDetail: {
    id: string;
  };
  SubmitCommunityRecipe: undefined;
  Settings: { section?: SettingsSection } | undefined;
  Cellar:
    | {
        tabTransition?: "slide_from_left" | "slide_from_right";
      }
    | undefined;
  WineDetail: { id: string };
  CellarHistory: undefined;
  WineEditor: { id?: string; draft?: WineDraft } | undefined;
  CellarImport: { mode: CellarImportMode };
  Sommelier: { recipeId?: string; mealTitle?: string; question?: string; wineId?: string } | undefined;
  Privacy: undefined;
};

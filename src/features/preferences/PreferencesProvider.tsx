import { reinstallStorage } from "../storage/reinstallStorage";
import * as SecureStore from "expo-secure-store";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";
import i18n from "../../i18n";
import { isRecipeLanguage, type RecipeLanguage } from "../community/communityLanguages";
import {
  isAppLanguage,
  resolveAppLanguage,
  type AppLanguage
} from "../../i18n/languages";
import { isLegacyDefaultModel } from "../import/llmModels";
import {
  LLM_PROVIDERS,
  type LlmProviderId
} from "../import/photoRecipeImport";
import {
  DEFAULT_RECIPE_AUTO_REFRESH,
  isRecipeAutoRefresh,
  type RecipeAutoRefresh
} from "../recipes/autoRefresh";

export type { AppLanguage, RecipeAutoRefresh };

export type LlmSettings = {
  providerId: LlmProviderId;
  apiKey: string;
  baseUrl: string;
  model: string;
};

type PreferencesContextValue = {
  hydrated: boolean;
  keepScreenAwake: boolean;
  keepRecipesLocal: boolean;
  recipeAutoRefresh: RecipeAutoRefresh;
  enableBackupReminders: boolean;
  enableShoppingNotifications: boolean;
  language: AppLanguage;
  llmSettings: LlmSettings;
  showDefaultCategories: boolean | null;
  communityPseudonym: string | null;
  communityTranslationLanguage: RecipeLanguage | null;
  communityHomeSuggestions: boolean | null;
  nextcloudImageFolder: string;
  setKeepScreenAwake: (enabled: boolean) => Promise<void>;
  setKeepRecipesLocal: (enabled: boolean) => Promise<void>;
  setRecipeAutoRefresh: (value: RecipeAutoRefresh) => Promise<void>;
  setEnableBackupReminders: (enabled: boolean) => Promise<void>;
  setEnableShoppingNotifications: (enabled: boolean) => Promise<void>;
  setShowDefaultCategories: (enabled: boolean | null) => Promise<void>;
  setLanguage: (language: AppLanguage) => Promise<void>;
  setLlmSettings: (settings: LlmSettings) => Promise<void>;
  setCommunityPseudonym: (pseudo: string | null) => Promise<void>;
  setCommunityTranslationLanguage: (language: RecipeLanguage) => Promise<void>;
  setCommunityHomeSuggestions: (enabled: boolean) => Promise<void>;
  setNextcloudImageFolder: (folder: string) => Promise<void>;
};

const KEEP_AWAKE_KEY = "preferences.keepScreenAwake";
const KEEP_RECIPES_LOCAL_KEY = "preferences.keepRecipesLocal";
const RECIPE_AUTO_REFRESH_KEY = "preferences.recipeAutoRefresh";
const ENABLE_BACKUP_REMINDERS_KEY = "preferences.enableBackupReminders";
const ENABLE_SHOPPING_NOTIFICATIONS_KEY = "preferences.enableShoppingNotifications";
const SHOW_DEFAULT_CATEGORIES_KEY = "preferences.showDefaultCategories";
const LANGUAGE_KEY = "preferences.language";
const LANGUAGE_USER_SET_KEY = "preferences.language.userSet";
const LLM_PROVIDER_KEY = "preferences.llm.provider";
const LLM_BASE_URL_KEY = "preferences.llm.baseUrl";
const LLM_MODEL_KEY = "preferences.llm.model";
const LLM_API_KEY_SECURE = "preferences.llm.apiKey";
const COMMUNITY_PSEUDONYM_KEY = "preferences.communityPseudonym";
const COMMUNITY_TRANSLATION_LANGUAGE_KEY = "preferences.communityTranslationLanguage";
export const COMMUNITY_HOME_SUGGESTIONS_KEY = "preferences.communityHomeSuggestions";
const NEXTCLOUD_IMAGE_FOLDER_KEY = "preferences.nextcloudImageFolder";

const DEFAULT_PROVIDER = LLM_PROVIDERS[0];
const DEFAULT_LLM_SETTINGS: LlmSettings = {
  providerId: DEFAULT_PROVIDER.id,
  apiKey: "",
  baseUrl: DEFAULT_PROVIDER.baseUrl,
  // Empty: the provider's recommended model, chosen automatically.
  model: ""
};

const PreferencesContext = createContext<PreferencesContextValue | undefined>(
  undefined
);

export function PreferencesProvider({
  children
}: {
  children: React.ReactNode;
}) {
  const [hydrated, setHydrated] = useState(false);
  const [keepScreenAwake, setKeepScreenAwakeState] = useState(true);
  const [keepRecipesLocal, setKeepRecipesLocalState] = useState(true);
  const [recipeAutoRefresh, setRecipeAutoRefreshState] =
    useState<RecipeAutoRefresh>(DEFAULT_RECIPE_AUTO_REFRESH);
  const [enableBackupReminders, setEnableBackupRemindersState] = useState(true);
  const [enableShoppingNotifications, setEnableShoppingNotificationsState] = useState(true);
  const [showDefaultCategories, setShowDefaultCategoriesState] = useState<boolean | null>(null);
  const [language, setLanguageState] = useState<AppLanguage>(
    resolveAppLanguage(i18n.language)
  );
  const [communityPseudonym, setCommunityPseudonymState] = useState<string | null>(null);
  const [communityTranslationLanguage, setCommunityTranslationLanguageState] = useState<RecipeLanguage | null>(null);
  const [communityHomeSuggestions, setCommunityHomeSuggestionsState] = useState<boolean | null>(null);
  const [llmSettings, setLlmSettingsState] = useState<LlmSettings>(
    DEFAULT_LLM_SETTINGS
  );
  const [nextcloudImageFolder, setNextcloudImageFolderState] = useState("");

  useEffect(() => {
    void Promise.allSettled([
      reinstallStorage.getItem(KEEP_AWAKE_KEY),
      reinstallStorage.getItem(KEEP_RECIPES_LOCAL_KEY),
      reinstallStorage.getItem(RECIPE_AUTO_REFRESH_KEY),
      reinstallStorage.getItem(ENABLE_BACKUP_REMINDERS_KEY),
      reinstallStorage.getItem(ENABLE_SHOPPING_NOTIFICATIONS_KEY),
      reinstallStorage.getItem(SHOW_DEFAULT_CATEGORIES_KEY),
      reinstallStorage.getItem(LANGUAGE_KEY),
      reinstallStorage.getItem(LANGUAGE_USER_SET_KEY),
      reinstallStorage.getItem(LLM_PROVIDER_KEY),
      reinstallStorage.getItem(LLM_BASE_URL_KEY),
      reinstallStorage.getItem(LLM_MODEL_KEY),
      SecureStore.getItemAsync(LLM_API_KEY_SECURE),
      reinstallStorage.getItem(COMMUNITY_PSEUDONYM_KEY),
      reinstallStorage.getItem(NEXTCLOUD_IMAGE_FOLDER_KEY),
      reinstallStorage.getItem(COMMUNITY_TRANSLATION_LANGUAGE_KEY),
      reinstallStorage.getItem(COMMUNITY_HOME_SUGGESTIONS_KEY)
    ]).then((results) => results.map((result) => {
      if (result.status === "fulfilled") return result.value;
      console.warn("preferences", "Could not restore setting", result.reason);
      return null;
    })).then(
      ([
        storedKeepAwake,
        storedKeepRecipesLocal,
        storedRecipeAutoRefresh,
        storedEnableBackupReminders,
        storedEnableShoppingNotifications,
        storedShowDefaultCategories,
        storedLanguage,
        storedUserSet,
        storedProviderId,
        storedBaseUrl,
        storedModel,
        storedApiKey,
        storedCommunityPseudonym,
        storedNextcloudImageFolder,
        storedCommunityTranslationLanguage,
        storedCommunityHomeSuggestions
      ]) => {
        if (storedKeepAwake === "true" || storedKeepAwake === "false") {
          setKeepScreenAwakeState(storedKeepAwake === "true");
        }
        if (
          storedKeepRecipesLocal === "true" ||
          storedKeepRecipesLocal === "false"
        ) {
          setKeepRecipesLocalState(storedKeepRecipesLocal === "true");
        }
        if (isRecipeAutoRefresh(storedRecipeAutoRefresh)) {
          setRecipeAutoRefreshState(storedRecipeAutoRefresh);
        }
        if (
          storedEnableBackupReminders === "true" ||
          storedEnableBackupReminders === "false"
        ) {
          setEnableBackupRemindersState(storedEnableBackupReminders === "true");
        }
        if (
          storedEnableShoppingNotifications === "true" ||
          storedEnableShoppingNotifications === "false"
        ) {
          setEnableShoppingNotificationsState(storedEnableShoppingNotifications === "true");
        }
        if (
          storedShowDefaultCategories === "true" ||
          storedShowDefaultCategories === "false"
        ) {
          setShowDefaultCategoriesState(storedShowDefaultCategories === "true");
        }
        if (storedUserSet === "true" && isAppLanguage(storedLanguage)) {
          setLanguageState(storedLanguage);
          void i18n.changeLanguage(storedLanguage);
        }
        const preset =
          LLM_PROVIDERS.find((p) => p.id === storedProviderId) ??
          LLM_PROVIDERS[0];
        const providerId = preset.id;
        setLlmSettingsState({
          providerId,
          apiKey: storedApiKey ?? "",
          baseUrl: storedBaseUrl ?? preset.baseUrl,
          // Older versions stored the preset default; it now follows the newest model.
          model: storedModel && !isLegacyDefaultModel(providerId, storedModel) ? storedModel : ""
        });
        if (storedCommunityPseudonym !== null) {
          setCommunityPseudonymState(storedCommunityPseudonym);
        }
        if (isRecipeLanguage(storedCommunityTranslationLanguage)) {
          setCommunityTranslationLanguageState(storedCommunityTranslationLanguage);
        }
        if (storedCommunityHomeSuggestions === "true" || storedCommunityHomeSuggestions === "false")
          setCommunityHomeSuggestionsState(storedCommunityHomeSuggestions === "true");
        if (storedNextcloudImageFolder !== null && storedNextcloudImageFolder !== undefined) {
          setNextcloudImageFolderState(storedNextcloudImageFolder);
        }
      }
    ).catch((error: unknown) => {
      console.warn("preferences", "Could not restore settings", error);
    }).finally(() => setHydrated(true));
  }, []);

  const setKeepScreenAwake = useCallback(async (enabled: boolean) => {
    setKeepScreenAwakeState(enabled);
    await reinstallStorage.setItem(KEEP_AWAKE_KEY, String(enabled));
  }, []);

  const setKeepRecipesLocal = useCallback(async (enabled: boolean) => {
    setKeepRecipesLocalState(enabled);
    await reinstallStorage.setItem(KEEP_RECIPES_LOCAL_KEY, String(enabled));
  }, []);

  const setRecipeAutoRefresh = useCallback(async (next: RecipeAutoRefresh) => {
    setRecipeAutoRefreshState(next);
    await reinstallStorage.setItem(RECIPE_AUTO_REFRESH_KEY, next);
  }, []);

  const setEnableBackupReminders = useCallback(async (enabled: boolean) => {
    setEnableBackupRemindersState(enabled);
    await reinstallStorage.setItem(ENABLE_BACKUP_REMINDERS_KEY, String(enabled));
  }, []);

  const setEnableShoppingNotifications = useCallback(async (enabled: boolean) => {
    setEnableShoppingNotificationsState(enabled);
    await reinstallStorage.setItem(ENABLE_SHOPPING_NOTIFICATIONS_KEY, String(enabled));
  }, []);

  const setShowDefaultCategories = useCallback(async (enabled: boolean | null) => {
    setShowDefaultCategoriesState(enabled);
    if (enabled === null) {
      await reinstallStorage.removeItem(SHOW_DEFAULT_CATEGORIES_KEY);
    } else {
      await reinstallStorage.setItem(SHOW_DEFAULT_CATEGORIES_KEY, String(enabled));
    }
  }, []);

  const setLanguage = useCallback(async (nextLanguage: AppLanguage) => {
    setLanguageState(nextLanguage);
    await reinstallStorage.setItem(LANGUAGE_KEY, nextLanguage);
    await reinstallStorage.setItem(LANGUAGE_USER_SET_KEY, "true");
    await i18n.changeLanguage(nextLanguage);
  }, []);

  const setLlmSettings = useCallback(async (next: LlmSettings) => {
    setLlmSettingsState(next);
    await reinstallStorage.setItem(LLM_PROVIDER_KEY, next.providerId);
    await reinstallStorage.setItem(LLM_BASE_URL_KEY, next.baseUrl);
    await reinstallStorage.setItem(LLM_MODEL_KEY, next.model);
    if (next.apiKey) {
      await SecureStore.setItemAsync(LLM_API_KEY_SECURE, next.apiKey);
    } else {
      await SecureStore.deleteItemAsync(LLM_API_KEY_SECURE);
    }
  }, []);

  const setCommunityPseudonym = useCallback(async (pseudo: string | null) => {
    setCommunityPseudonymState(pseudo);
    if (pseudo === null) {
      await reinstallStorage.removeItem(COMMUNITY_PSEUDONYM_KEY);
    } else {
      await reinstallStorage.setItem(COMMUNITY_PSEUDONYM_KEY, pseudo);
    }
  }, []);

  const setNextcloudImageFolder = useCallback(async (folder: string) => {
    setNextcloudImageFolderState(folder);
    await reinstallStorage.setItem(NEXTCLOUD_IMAGE_FOLDER_KEY, folder);
  }, []);

  const setCommunityTranslationLanguage = useCallback(async (language: RecipeLanguage) => {
    setCommunityTranslationLanguageState(language);
    try { await reinstallStorage.setItem(COMMUNITY_TRANSLATION_LANGUAGE_KEY, language); } catch {
      console.warn("community", "Could not save translation language");
    }
  }, []);

  const setCommunityHomeSuggestions = useCallback(async (enabled: boolean) => {
    await reinstallStorage.setItem(COMMUNITY_HOME_SUGGESTIONS_KEY, String(enabled));
    setCommunityHomeSuggestionsState(enabled);
  }, []);

  const value = useMemo(
    () => ({
      hydrated,
      keepScreenAwake,
      keepRecipesLocal,
      recipeAutoRefresh,
      enableBackupReminders,
      enableShoppingNotifications,
      showDefaultCategories,
      language,
      llmSettings,
      communityPseudonym,
      communityTranslationLanguage,
      communityHomeSuggestions,
      nextcloudImageFolder,
      setKeepScreenAwake,
      setKeepRecipesLocal,
      setRecipeAutoRefresh,
      setEnableBackupReminders,
      setEnableShoppingNotifications,
      setShowDefaultCategories,
      setLanguage,
      setLlmSettings,
      setCommunityPseudonym,
      setCommunityTranslationLanguage,
      setCommunityHomeSuggestions,
      setNextcloudImageFolder
    }),
    [
      hydrated,
      keepScreenAwake,
      keepRecipesLocal,
      recipeAutoRefresh,
      enableBackupReminders,
      enableShoppingNotifications,
      showDefaultCategories,
      language,
      llmSettings,
      communityPseudonym,
      communityTranslationLanguage,
      communityHomeSuggestions,
      nextcloudImageFolder,
      setKeepScreenAwake,
      setKeepRecipesLocal,
      setRecipeAutoRefresh,
      setEnableBackupReminders,
      setEnableShoppingNotifications,
      setShowDefaultCategories,
      setLanguage,
      setLlmSettings,
      setCommunityPseudonym,
      setCommunityTranslationLanguage,
      setCommunityHomeSuggestions,
      setNextcloudImageFolder
    ]
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const value = useContext(PreferencesContext);
  if (!value) {
    throw new Error("usePreferences must be used inside PreferencesProvider");
  }
  return value;
}

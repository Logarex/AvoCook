import * as Notifications from "expo-notifications";
import { CookingTimerPersistence } from "./features/kitchen/CookingTimerPersistence";
import { getKitchenNative } from "./features/kitchen/kitchenNative";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  NavigationContainer,
  useNavigation,
  useNavigationContainerRef,
} from "@react-navigation/native";
import {
  createNativeStackNavigator,
  type NativeStackNavigationProp,
} from "@react-navigation/native-stack";
import { registerRootComponent } from "expo";
import { useShareIntent } from "expo-share-intent";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
  AppState,
  ActivityIndicator,
  Alert,
  Linking,
  StyleSheet,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppLogo } from "./components/AppLogo";
import "./i18n";
import { useTranslation } from "react-i18next";
import packageInfo from "../package.json";
import { AppText } from "./components/AppText";
import type { BottomNavigationTab } from "./components/BottomNavigation";
import { AdaptiveNavigationLayout } from "./components/AdaptiveNavigationLayout";
import { LongActionToastProvider } from "./components/LongActionToast";
import { useReducedMotion } from "./features/accessibility/useReducedMotion";
import { AuthProvider, useAuth } from "./features/auth/AuthProvider";
import { initFirebaseAuth } from "./features/firebase/firebaseClient";
import { logService } from "./features/logging/logService";
import { useOnboarding } from "./features/onboarding/useOnboarding";
import { PreferencesProvider } from "./features/preferences/PreferencesProvider";
import { MainTabsProvider } from "./features/preferences/MainTabsProvider";
import { MAIN_TAB_ROUTES, navigateToMainTab } from "./navigation/mainTabNavigation";
import { CellarScreen } from "./screens/cellar/CellarScreen";
import { WineDetailScreen } from "./screens/cellar/WineDetailScreen";
import { WineEditorScreen } from "./screens/cellar/WineEditorScreen";
import { CellarImportScreen } from "./screens/cellar/CellarImportScreen";
import { CellarHistoryScreen } from "./screens/cellar/CellarHistoryScreen";
import { SommelierScreen } from "./screens/cellar/SommelierScreen";
import { ICloudSyncProvider } from "./features/icloud/ICloudSyncProvider";
import { KitchenProvider } from "./features/kitchen/KitchenProvider";
import { KitchenScreen } from "./screens/KitchenScreen";
import { FridgeRecipeScreen } from "./screens/FridgeRecipeScreen";
import { CookingScreen } from "./screens/CookingScreen";
import { RecipeJournalScreen } from "./screens/RecipeJournalScreen";
import { RecipesProvider, useRecipes } from "./features/recipes/RecipesProvider";
import {
  ShoppingListProvider,
  useShoppingList,
} from "./features/shopping/ShoppingListProvider";
import { TimersProvider } from "./features/timers/TimersProvider";
import type { RootStackParamList } from "./navigation/types";
import { parseAppLink } from "./features/linking/appLinks";
import { SCREENSHOT_HOST, ScreenshotHarness } from "./features/screenshots/ScreenshotHarness";
import { CommunityDetailScreen } from "./screens/CommunityDetailScreen";
import { CommunityScreen } from "./screens/CommunityScreen";
import { ImportRecipeScreen } from "./screens/ImportRecipeScreen";
import { LoginScreen } from "./screens/LoginScreen";
import { PrivacyScreen } from "./screens/PrivacyScreen";
import { RecipeDetailScreen } from "./screens/RecipeDetailScreen";
import { RecipeEditorScreen } from "./screens/RecipeEditorScreen";
import { RecipeListScreen } from "./screens/RecipeListScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { ShoppingListScreen } from "./screens/ShoppingListScreen";
import { SubmitCommunityRecipeScreen } from "./screens/SubmitCommunityRecipeScreen";
import { TourScreen } from "./screens/TourScreen";
import { UpdateScreen } from "./screens/UpdateScreen";
import { GlassProvider } from "./theme/GlassProvider";
import { AppThemeProvider, useAppTheme } from "./theme/ThemeProvider";

const Stack = createNativeStackNavigator<RootStackParamList>();

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  React.useEffect(() => {
    logService.info("app", "App started", {
      version: packageInfo.version,
      startedAt: new Date().toISOString(),
    });
    initFirebaseAuth();
    const subscription = AppState.addEventListener("change", (state) => logService.info("app", "App state changed", { state }));
    return () => subscription.remove();
  }, []);

  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <AppThemeProvider>
          <GlassProvider>
            <PreferencesProvider>
              <MainTabsProvider>
              <AuthProvider>
                <LongActionToastProvider>
                  <RecipesProvider>
                    <ShoppingListProvider>
                      <KitchenProvider>
                        <ICloudSyncProvider>
                          <TimersProvider>
                            <CookingTimerPersistence />
                            <RootNavigator />
                          </TimersProvider>
                        </ICloudSyncProvider>
                      </KitchenProvider>
                    </ShoppingListProvider>
                  </RecipesProvider>
                </LongActionToastProvider>
              </AuthProvider>
              </MainTabsProvider>
            </PreferencesProvider>
          </GlassProvider>
        </AppThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigator() {
  const { credentials, hydrated, isLocalMode } = useAuth();
  const { colors, isDark, navTheme } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const { tourDone, showUpdateScreen, onboardingHydrated } = useOnboarding();
  const navigationRef = useNavigationContainerRef<RootStackParamList>();
  const [currentRoute, setCurrentRoute] = useState<string>();
  const lastTab = useLastMainTab();
  const { hydrated: recipesHydrated } = useRecipes();
  const onStartupLayout = React.useCallback(() => {
    void SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  if (!hydrated || !onboardingHydrated || !lastTab.hydrated || ((credentials || isLocalMode) && !recipesHydrated)) {
    return (
      <View onLayout={onStartupLayout} style={[styles.loading, { backgroundColor: colors.background }]}>
        <AppLogo style={styles.loadingLogo} />
        <ActivityIndicator color={colors.primary} />
        <AppText muted>AvoCook</AppText>
      </View>
    );
  }

  const isAuthenticated = Boolean(credentials || isLocalMode);
  const initialRoute: keyof RootStackParamList = !isAuthenticated
    ? "Login"
    : !tourDone
      ? "Tour"
      : showUpdateScreen
        ? "Update"
        : lastTab.route ?? "Recipes";
  const route = currentRoute ?? initialRoute;
  const currentTab: BottomNavigationTab | undefined = MAIN_TAB_ROUTES[route];
  const syncCurrentRoute = () => {
    const name = navigationRef.getCurrentRoute()?.name;
    setCurrentRoute(name);
    if (name && MAIN_TAB_ROUTES[name]) lastTab.remember(name as LastTabRoute);
  };

  return (
    <View onLayout={onStartupLayout} style={[styles.flex, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <NavigationContainer
        theme={navTheme}
        ref={navigationRef}
        onReady={syncCurrentRoute}
        onStateChange={syncCurrentRoute}
      >
        {SCREENSHOT_HOST ? <ScreenshotHarness /> : null}
        {isAuthenticated ? <ShareIntentHandler /> : null}
        {isAuthenticated ? <KitchenNotificationHandler /> : null}
        {isAuthenticated ? <AppLinkHandler /> : null}
        {isAuthenticated ? <RemindersOnboardingPrompt /> : null}
        <AdaptiveNavigationLayout
          current={currentTab}
          onNavigate={(tab) => {
            if (tab === currentTab) return;
            navigateToMainTab(navigationRef.navigate as never, tab);
          }}
        >
          <Stack.Navigator
            initialRouteName={initialRoute}
            screenOptions={({ route }) => ({
              animation: getStackAnimation(route.name, reducedMotion),
              headerShown: false,
            })}
          >
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Tour" component={TourScreen} />
            <Stack.Screen name="Update" component={UpdateScreen} />
            <Stack.Screen name="Recipes" component={RecipeListScreen} />
            <Stack.Screen name="Kitchen" component={KitchenScreen} />
            <Stack.Screen name="Planning" component={KitchenScreen} />
            <Stack.Screen name="FridgeRecipe" component={FridgeRecipeScreen} />
            <Stack.Screen name="Cooking" component={CookingScreen} />
            <Stack.Screen
              name="RecipeJournal"
              component={RecipeJournalScreen}
            />
            <Stack.Screen name="RecipeDetail" component={RecipeDetailScreen} />
            <Stack.Screen name="RecipeEditor" component={RecipeEditorScreen} />
            <Stack.Screen name="ImportRecipe" component={ImportRecipeScreen} />
            <Stack.Screen name="ShoppingList" component={ShoppingListScreen} />
            <Stack.Screen name="Community" component={CommunityScreen} />
            <Stack.Screen
              name="CommunityDetail"
              component={CommunityDetailScreen}
            />
            <Stack.Screen
              name="SubmitCommunityRecipe"
              component={SubmitCommunityRecipeScreen}
            />
            <Stack.Screen name="Settings" component={SettingsScreen} />
            <Stack.Screen name="Cellar" component={CellarScreen} />
            <Stack.Screen name="WineDetail" component={WineDetailScreen} />
            <Stack.Screen name="WineEditor" component={WineEditorScreen} />
            <Stack.Screen name="CellarImport" component={CellarImportScreen} />
            <Stack.Screen name="CellarHistory" component={CellarHistoryScreen} />
            <Stack.Screen name="Sommelier" component={SommelierScreen} />

            <Stack.Screen name="Privacy" component={PrivacyScreen} />
          </Stack.Navigator>
        </AdaptiveNavigationLayout>
      </NavigationContainer>
    </View>
  );
}

const LAST_TAB_KEY = "navigation.lastTab";
type LastTabRoute = "Recipes" | "Planning" | "Kitchen" | "ShoppingList" | "Community" | "Cellar";

/**
 * The tab open when the app was last used. iOS closes apps left in the
 * background; reopening on that tab instead of Recipes feels like nothing happened.
 */
function useLastMainTab() {
  const [state, setState] = useState<{ hydrated: boolean; route: LastTabRoute | null }>({ hydrated: false, route: null });
  useEffect(() => {
    void AsyncStorage.getItem(LAST_TAB_KEY)
      .then((value) => setState({ hydrated: true, route: value && MAIN_TAB_ROUTES[value] ? (value as LastTabRoute) : null }))
      .catch(() => setState({ hydrated: true, route: null }));
  }, []);
  const remember = React.useCallback((route: LastTabRoute) => {
    void AsyncStorage.setItem(LAST_TAB_KEY, route).catch(() => undefined);
  }, []);
  return { ...state, remember };
}

function KitchenNotificationHandler() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { mode, loading } = useShoppingList();
  const sharedCode = mode.kind === "firebase" ? mode.code : null;
  useEffect(() => {
    if (loading) return;
    let mounted = true;
    const handled = new Set<string>();
    const open = (response: Notifications.NotificationResponse | null) => {
      if (!mounted || !response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
      const { identifier, content } = response.notification.request;
      if (content.data?.kind !== "shopping" || content.data?.code !== sharedCode || handled.has(identifier)) return;
      handled.add(identifier);
      navigation.navigate("ShoppingList");
      void Notifications.clearLastNotificationResponseAsync().catch(() => undefined);
    };
    void Notifications.getLastNotificationResponseAsync().then(open).catch(() => undefined);
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => { mounted = false; subscription.remove(); };
  }, [navigation, sharedCode, loading]);
  useEffect(() => {
    let mounted = true;
    const native = getKitchenNative();
    const open = () => {
      void native
        ?.consumeStockReminderOpen()
        .then((pending) => {
          if (mounted && pending)
            navigation.navigate("Kitchen", { section: "stock" });
        })
        .catch(() => undefined);
    };
    open();
    const subscription = native?.addListener("stockReminderOpen", open);
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") open();
    });
    return () => {
      mounted = false;
      subscription?.remove();
      appState.remove();
    };
  }, [navigation]);
  return null;
}

/** Opens screens requested by widgets, Live Activities, Spotlight and Siri. */
function AppLinkHandler() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { addItem, loading } = useShoppingList();
  const { t } = useTranslation();
  useEffect(() => {
    if (loading) return;
    let mounted = true;
    const handle = (url: string | null | undefined) => {
      const link = parseAppLink(url);
      if (!mounted || !link) return;
      if (link.kind === "recipe") navigation.navigate("RecipeDetail", { id: link.id });
      else if (link.kind === "community") navigation.navigate("CommunityDetail", { id: link.id });
      else if (link.kind === "today") navigation.navigate("Planning", { section: "today" });
      else if (link.kind === "stock") navigation.navigate("Kitchen", { section: "stock" });
      else if (link.kind === "cellar") navigation.navigate("Cellar");
      else if (link.kind === "wine") navigation.navigate("WineDetail", { id: link.id });
      else {
        navigation.navigate("ShoppingList");
        if (link.add)
          void addItem(link.add).catch(() =>
            Alert.alert(t("common.error"), t("shoppingModes.editError")),
          );
      }
    };
    const native = getKitchenNative();
    const consume = () => {
      void native?.consumePendingLink?.().then(handle).catch(() => undefined);
    };
    void Linking.getInitialURL().then(handle).catch(() => undefined);
    consume();
    const urls = Linking.addEventListener("url", ({ url }) => handle(url));
    const queued = native?.addListener("linkOpen", consume);
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") consume();
    });
    return () => {
      mounted = false;
      urls.remove();
      queued?.remove();
      appState.remove();
    };
  }, [navigation, addItem, loading, t]);
  return null;
}

function ShareIntentHandler() {
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntent();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  React.useEffect(() => {
    if (!hasShareIntent || !shareIntent.type) {
      return;
    }

    const timer = setTimeout(() => {
      try {
        if (shareIntent.type === "weburl" && shareIntent.webUrl) {
          const rawUrl = shareIntent.webUrl.trim();
          if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) {
            navigation.navigate("ImportRecipe", { url: rawUrl });
          }
        } else if (shareIntent.type === "text" && shareIntent.text) {
          const rawText = shareIntent.text.trim();
          const urlMatch = rawText.match(/https?:\/\/[^\s]+/);
          if (urlMatch && urlMatch[0]) {
            navigation.navigate("ImportRecipe", { url: urlMatch[0] });
          }
        } else if (
          shareIntent.type === "file" &&
          shareIntent.files?.[0]?.path
        ) {
          const filePath = shareIntent.files[0].path;
          navigation.navigate("ImportRecipe", { fileUri: filePath });
        }
      } catch {}
      resetShareIntent();
    }, 150);

    return () => clearTimeout(timer);
  }, [hasShareIntent, shareIntent, navigation, resetShareIntent]);

  return null;
}

function RemindersOnboardingPrompt() {
  const { sync, items } = useShoppingList();
  const { t } = useTranslation();
  const [prompted, setPrompted] = useState(true);

  useEffect(() => {
    async function checkPrompt() {
      if (!sync.available) return;
      const done = await AsyncStorage.getItem("remindersPromptDone");
      if (!done && !sync.linked) {
        setPrompted(false);
      }
    }
    void checkPrompt();
  }, [sync.available, sync.linked]);

  useEffect(() => {
    if (!prompted && sync.available) {
      setPrompted(true);
      void AsyncStorage.setItem("remindersPromptDone", "true");
      Alert.alert(
        t("shoppingList.syncBannerTitle"),
        t("shoppingList.syncBannerBody"),
        [
          { text: t("common.cancel"), style: "cancel" },
          {
            text: t("shoppingList.syncEnable"),
            onPress: () => void sync.enableSync(items),
          },
        ],
      );
    }
  }, [prompted, sync, items, t]);

  return null;
}

function getStackAnimation(
  routeName: keyof RootStackParamList,
  reducedMotion: boolean,
) {
  if (
    reducedMotion ||
    routeName === "Recipes" ||
    routeName === "Kitchen" ||
    routeName === "Planning" ||
    routeName === "Community" ||
    routeName === "Cellar" ||
    routeName === "ShoppingList"
  ) {
    return "none";
  }
  return "slide_from_right";
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  loading: {
    alignItems: "center",
    flex: 1,
    gap: 14,
    justifyContent: "center",
  },
  loadingLogo: {
    height: 96,
    width: 96,
  },
});

registerRootComponent(App);

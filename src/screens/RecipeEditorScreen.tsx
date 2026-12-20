import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { usePreventRemove } from "@react-navigation/native";
import { Image as ExpoImage } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { Check, ImagePlus, Link, Plus, X } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActionMenu } from "../components/ActionMenu";
import { AppText } from "../components/AppText";
import { DisclosureSection } from "../components/DisclosureSection";
import { IconButton } from "../components/IconButton";
import { PrimaryButton } from "../components/PrimaryButton";
import { Screen } from "../components/Screen";
import { ScreenHeader } from "../components/ScreenHeader";
import { TextField } from "../components/TextField";
import { useAuth } from "../features/auth/AuthProvider";
import {
  markdownToPlainText,
} from "../features/markdown/markdown";
import { getRecipeCategoryLabel } from "../features/recipes/categories";
import {
  getEditableRecipeImageSource,
  isCookbookImageEndpoint,
} from "../features/recipes/recipeImageReferences";
import { persistRecipeImage } from "../features/recipes/recipeImages";
import {
  createRecipeEditorRows,
  ingredientLine,
  serializeRecipeEditorRows,
  type RecipeEditorRow,
  type StepEditorRow,
} from "../features/recipes/recipeLayout";
import { useRecipes } from "../features/recipes/RecipesProvider";
import {
  createEmptyRecipe,
  normalizeRecipe,
  type Nutrition,
  type NutritionValue,
} from "../features/recipes/types";
import type { RootStackParamList } from "../navigation/types";
import { StepTags, StepTag } from "./recipeDetail/StepTags";
import { spacing } from "../theme/colors";
import { useAppTheme } from "../theme/ThemeProvider";
import { isoDurationToMinutes, minutesToIsoDuration } from "../utils/duration";
import {
  applyKeywordSuggestion,
  expandEditableListItem,
  isMultilinePaste,
  getKeywordSuggestions,
  mergeNutritionForSave,
  normalizeSuggestionSearch,
} from "./recipeEditorHelpers";

type Props = NativeStackScreenProps<RootStackParamList, "RecipeEditor">;

export function RecipeEditorScreen({ navigation, route }: Props) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { getClient } = useAuth();
  const { createRecipe, customCategories, getRecipe, recipes, updateRecipe } =
    useRecipes();
  const liveRecipe = route.params.id ? getRecipe(route.params.id) : undefined;
  // Snapshot the recipe being edited: background syncs replace the recipe
  // object every minute, and re-seeding the form from it would wipe the
  // user's unsaved edits (issue #129). Only pick up the recipe once it has
  // loaded, or when the editor is pointed at another recipe.
  const [editedRecipe, setEditedRecipe] = useState(() => ({
    id: route.params.id,
    recipe: liveRecipe,
  }));
  if (
    editedRecipe.id !== route.params.id ||
    (!editedRecipe.recipe && liveRecipe)
  ) {
    setEditedRecipe({ id: route.params.id, recipe: liveRecipe });
  }
  const existingRecipe =
    editedRecipe.id === route.params.id ? editedRecipe.recipe : liveRecipe;
  const initialRecipe = useMemo(
    () =>
      existingRecipe ??
      (route.params.draft
        ? normalizeRecipe({
            ...route.params.draft,
            id: null,
            recipe_id: undefined,
          })
        : undefined) ??
      normalizeRecipe({
        ...createEmptyRecipe(),
        recipeCategory: route.params.category ?? "",
      }),
    [existingRecipe, route.params.category, route.params.draft],
  );

  const [name, setName] = useState(initialRecipe.name);
  const [description, setDescription] = useState(initialRecipe.description);
  const [sourceName, setSourceName] = useState(initialRecipe.sourceName);
  const [sourceUrl, setSourceUrl] = useState(initialRecipe.url);
  const [showSourceFields, setShowSourceFields] = useState(
    Boolean(initialRecipe.sourceName || initialRecipe.url),
  );
  const [photoUrl, setPhotoUrl] = useState(
    getEditableRecipeImageSource(initialRecipe),
  );
  const [photoLocalUri, setPhotoLocalUri] = useState("");
  const [category, setCategory] = useState(initialRecipe.recipeCategory);
  const [keywords, setKeywords] = useState(initialRecipe.keywords);
  const [recipeYield, setRecipeYield] = useState(
    String(initialRecipe.recipeYield || 1),
  );
  const [showServings, setShowServings] = useState(
    !initialRecipe.localMeta?.hideServings,
  );
  const [prepMinutes, setPrepMinutes] = useState(
    minutesToString(initialRecipe.prepTime),
  );
  const [cookMinutes, setCookMinutes] = useState(
    minutesToString(initialRecipe.cookTime),
  );
  const [totalMinutes, setTotalMinutes] = useState(
    minutesToString(initialRecipe.totalTime),
  );
  const rowSequence = useRef(0);
  const nextRowId = useCallback(() => ++rowSequence.current, []);
  const [rows, setRows] = useState(() => createRecipeEditorRows(initialRecipe, nextRowId));
  const { ingredients, steps, tools } = rows;
  const [linkEditorId, setLinkEditorId] = useState<number>();
  const initialNutrition = useMemo(
    () => normalizeNutritionForEditor(initialRecipe.nutrition),
    [initialRecipe.nutrition],
  );
  const [calories, setCalories] = useState(initialNutrition.calories);
  const [carbohydrates, setCarbohydrates] = useState(
    initialNutrition.carbohydrates,
  );
  const [sugar, setSugar] = useState(initialNutrition.sugar);
  const [fat, setFat] = useState(initialNutrition.fat);
  const [saturatedFat, setSaturatedFat] = useState(
    initialNutrition.saturatedFat,
  );
  const [sodium, setSodium] = useState(initialNutrition.sodium);
  const [fiber, setFiber] = useState(initialNutrition.fiber);
  const [protein, setProtein] = useState(initialNutrition.protein);
  const [saving, setSaving] = useState(false);
  const savedDraft = useRef(false);
  usePreventRemove(Boolean(route.params.draft), ({ data }) => {
    if (savedDraft.current) {
      navigation.dispatch(data.action);
      return;
    }
    if (saving) return;
    Alert.alert(t("kitchen.unsaved"), t("kitchen.unsavedBody"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("kitchen.discard"),
        style: "destructive",
        onPress: () => navigation.dispatch(data.action),
      },
    ]);
  });
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const categorySuggestions = useMemo(() => {
    const normalizedCategory = normalizeSuggestionSearch(category);
    const existingCategories = Array.from(
      new Set(
        [...customCategories, ...recipes.map((recipe) => recipe.recipeCategory)]
          .map((item) => item.replace(/\s+/g, " ").trim())
          .filter(Boolean),
      ),
    ).sort((left, right) =>
      left.localeCompare(right, undefined, { sensitivity: "base" }),
    );

    return existingCategories
      .filter((item) => {
        const normalizedItem = normalizeSuggestionSearch(item);
        return (
          !normalizedCategory || normalizedItem.includes(normalizedCategory)
        );
      })
      .map((id) => ({ id, label: getRecipeCategoryLabel(id, t) }))
      .sort((left, right) => left.label.localeCompare(right.label))
      .slice(0, 6);
  }, [category, customCategories, recipes, t]);
  const keywordSuggestions = useMemo(
    () => getKeywordSuggestions(keywords, recipes),
    [keywords, recipes],
  );
  const client = getClient();
  const photoClient = isCookbookImageEndpoint(photoUrl) ? client : null;
  const photoDisplayUri = photoLocalUri || photoUrl;
  const photoSource = photoDisplayUri
    ? {
        uri: photoDisplayUri,
        headers: !photoLocalUri
          ? photoClient?.getImageHeaders(photoUrl)
          : undefined,
      }
    : null;

  useEffect(() => {
    setName(initialRecipe.name);
    setDescription(initialRecipe.description);
    setSourceName(initialRecipe.sourceName);
    setSourceUrl(initialRecipe.url);
    setShowSourceFields(Boolean(initialRecipe.sourceName || initialRecipe.url));
    setPhotoUrl(getEditableRecipeImageSource(initialRecipe));
    setPhotoLocalUri("");
    setCategory(initialRecipe.recipeCategory);
    setKeywords(initialRecipe.keywords);
    setRecipeYield(String(initialRecipe.recipeYield || 1));
    setShowServings(!initialRecipe.localMeta?.hideServings);
    setPrepMinutes(minutesToString(initialRecipe.prepTime));
    setCookMinutes(minutesToString(initialRecipe.cookTime));
    setTotalMinutes(minutesToString(initialRecipe.totalTime));
    setRows(createRecipeEditorRows(initialRecipe, nextRowId));
    setLinkEditorId(undefined);
    setCalories(initialNutrition.calories);
    setCarbohydrates(initialNutrition.carbohydrates);
    setSugar(initialNutrition.sugar);
    setFat(initialNutrition.fat);
    setSaturatedFat(initialNutrition.saturatedFat);
    setSodium(initialNutrition.sodium);
    setFiber(initialNutrition.fiber);
    setProtein(initialNutrition.protein);
  }, [initialRecipe, initialNutrition, nextRowId]);

  async function handleSave() {
    if (!name.trim()) {
      setError(t("editor.requiredName"));
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const initialPhotoUrl = getEditableRecipeImageSource(initialRecipe);
      const imageFields =
        photoUrl === initialPhotoUrl
          ? {
              image: initialRecipe.image,
              imageUrl: initialRecipe.imageUrl,
              imagePlaceholderUrl: initialRecipe.imagePlaceholderUrl,
            }
          : {
              image: photoUrl,
              imageUrl: photoUrl,
              imagePlaceholderUrl: photoUrl,
            };
      const photoLocalMeta =
        photoUrl === initialPhotoUrl
          ? initialRecipe.localMeta
          : getLocalMetaAfterPhotoChange(
              initialRecipe.localMeta,
              photoUrl,
              photoLocalUri || undefined,
            );
      const localMeta = getLocalMetaAfterServingsVisibilityChange(
        photoLocalMeta,
        showServings,
      );
      const { layout, ...lists } = serializeRecipeEditorRows(ingredients, steps, tools);
      const recipe = normalizeRecipe({
        ...initialRecipe,
        name,
        description,
        sourceName,
        url: sourceUrl,
        ...imageFields,
        localMeta: { ...localMeta, layout },
        recipeCategory: category,
        keywords,
        recipeYield: Number.parseInt(recipeYield, 10) || 1,
        prepTime: minutesToIsoDuration(Number.parseInt(prepMinutes, 10)),
        cookTime: minutesToIsoDuration(Number.parseInt(cookMinutes, 10)),
        totalTime: minutesToIsoDuration(Number.parseInt(totalMinutes, 10)),
        ...lists,
        nutrition: mergeNutritionForSave(initialRecipe.nutrition, {
          "@type": "NutritionInformation",
          calories: formatNutritionValue(calories, "kcal"),
          carbohydrateContent: formatNutritionValue(carbohydrates, "g"),
          sugarContent: formatNutritionValue(sugar, "g"),
          fatContent: formatNutritionValue(fat, "g"),
          saturatedFatContent: formatNutritionValue(saturatedFat, "g"),
          sodiumContent: formatNutritionValue(sodium, "mg"),
          fiberContent: formatNutritionValue(fiber, "g"),
          proteinContent: formatNutritionValue(protein, "g"),
        }),
      });
      const saved = existingRecipe
        ? await updateRecipe(recipe)
        : await createRecipe(recipe);
      savedDraft.current = true;
      if (saved.id) {
        if (existingRecipe && navigation.canGoBack()) {
          navigation.goBack();
        } else {
          navigation.replace("RecipeDetail", { id: saved.id });
        }
      } else {
        navigation.goBack();
      }
    } catch (caught) {
      console.warn("recipes", "Could not save recipe", caught);
      setError(t("editor.saveFailed"));
    } finally {
      setSaving(false);
    }
  }

  async function handleChoosePhoto() {
    setUploadingPhoto(true);
    setError(null);
    try {
      // The system picker grants access to the selected photo without requiring
      // broad library access (which may be denied or blocked on Android).
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [4, 3],
        mediaTypes: ["images"],
        quality: 0.86,
      });

      if (result.canceled || !result.assets[0]?.uri) {
        return;
      }

      // Picker files live in a temporary cache. Keep a durable copy for offline
      // display, including when the recipe image is uploaded to Nextcloud.
      const localUri = await persistRecipeImage(result.assets[0].uri);
      if (client) {
        const remotePath = await client.uploadRecipeImage(localUri);
        setPhotoUrl(remotePath);
        setPhotoLocalUri(localUri);
      } else {
        setPhotoUrl(localUri);
        setPhotoLocalUri("");
      }
    } catch (caught) {
      console.warn("recipes", "Could not upload recipe photo", caught);
      setError(t("editor.photoUploadFailed"));
    } finally {
      setUploadingPhoto(false);
    }
  }

  return (
    <Screen
      contentStyle={{ paddingBottom: spacing.md + insets.bottom }}
      header={
        <ScreenHeader
          title={
            existingRecipe ? t("editor.editRecipe") : t("editor.newRecipe")
          }
          onBack={() => navigation.goBack()}
          actions={
            <IconButton
              disabled={saving || uploadingPhoto}
              icon={Check}
              label={saving ? t("common.loading") : t("common.save")}
              onPress={() => void handleSave()}
              tone="primary"
            />
          }
        />
      }
    >
      {error ? (
        <AppText accessibilityRole="alert" style={{ color: colors.danger }}>
          {error}
        </AppText>
      ) : null}
      <TextField
        markdown
        label={t("editor.name")}
        onChangeText={setName}
        value={name}
      />
      {photoUrl ? (
        <View style={styles.photoPreview}>
          <ExpoImage
            accessibilityLabel={name || t("editor.photoUrl")}
            accessibilityRole="image"
            source={photoSource}
            style={styles.photo}
            contentFit="cover"
          />
        </View>
      ) : null}
      <View style={styles.row}>
        <PrimaryButton
          disabled={uploadingPhoto}
          icon={ImagePlus}
          label={
            uploadingPhoto
              ? t("editor.photoUploading")
              : t("editor.choosePhoto")
          }
          onPress={() => void handleChoosePhoto()}
          style={styles.rowItem}
          variant="ghost"
        />
        {photoUrl ? (
          <PrimaryButton
            disabled={!photoUrl || uploadingPhoto}
            icon={X}
            label={t("editor.removePhoto")}
            onPress={() => {
              setPhotoUrl("");
              setPhotoLocalUri("");
            }}
            style={styles.rowItem}
            variant="danger-secondary"
          />
        ) : null}
      </View>
      <EditableLineList
        addLabel={t("editor.addIngredient")}
        itemLabel={(index) => t("editor.ingredientItem", { count: index + 1 })}
        label={t("editor.ingredients")}
        nextId={nextRowId}
        onChange={(ingredients) => setRows((current) => ({ ...current, ingredients }))}
        placeholder={t("editor.ingredientPlaceholder")}
        removeLabel={t("editor.removeIngredient")}
        renderDetails={(row, update) => (
          <View style={styles.lineItem}>
            <TextField
              containerStyle={styles.lineInput}
              label={t("editor.ingredientQuantity")}
              onChangeText={(quantity) => update({ ...row, quantity })}
              value={row.quantity ?? ""}
            />
            <TextField
              containerStyle={styles.lineInput}
              label={t("editor.ingredientGroup")}
              onChangeText={(group) => update({ ...row, group })}
              value={row.group ?? ""}
            />
          </View>
        )}
        values={ingredients}
      />
      <DisclosureSection title={t("editor.tools")} initiallyExpanded={false}>
        <EditableLineList
          addLabel={t("editor.addTool")}
          itemLabel={(index) => t("editor.toolItem", { count: index + 1 })}
          label={t("editor.tools")}
          hideHeading
          multiline
          nextId={nextRowId}
          onChange={(tools) => setRows((current) => ({ ...current, tools }))}
          placeholder={t("editor.tools")}
          removeLabel={t("editor.removeTool")}
          values={tools}
        />
      </DisclosureSection>
      <EditableLineList
        addLabel={t("editor.addInstruction")}
        itemLabel={(index) => t("editor.instructionItem", { count: index + 1 })}
        label={t("editor.instructions")}
        multiline
        moveDownLabel={t("editor.moveInstructionDown")}
        moveUpLabel={t("editor.moveInstructionUp")}
        nextId={nextRowId}
        onChange={(steps) => setRows((current) => ({ ...current, steps }))}
        placeholder={t("editor.instructionPlaceholder")}
        removeLabel={t("editor.removeInstruction")}
        renderDetails={(row, update) => (
          <View style={styles.stepLinks}>
            {linkEditorId === row.id ? (
              <StepLinkPicker
                key={row.id}
                ingredients={ingredients}
                tools={tools}
                row={row}
                onChange={update}
                onAdd={(kind, draft) => {
                  const item = { ...draft, id: nextRowId() };
                  setRows((current) => {
                    const existing = current[kind];
                    const first = existing[0];
                    const isPlaceholder = existing.length === 1 && !first.text &&
                      !("quantity" in first && first.quantity) && !("group" in first && first.group);
                    return {
                      ...current,
                      [kind]: isPlaceholder ? [item] : [...existing, item],
                      steps: current.steps.map((step) => step.id === row.id
                        ? { ...step, [kind]: [...(step[kind] ?? []), item.id] }
                        : step),
                    };
                  });
                }}
              />
            ) : (
              <StepTags
                ingredients={row.ingredients?.length ? ingredients.filter((item) => item.text.trim() && row.ingredients?.includes(item.id)).map((item) => ingredientLine(item.text, item.quantity ?? "")) : []}
                tools={row.tools?.length ? tools.filter((item) => item.text.trim() && row.tools?.includes(item.id)).map((item) => item.text) : []}
              />
            )}
            <PrimaryButton
              compact
              label={linkEditorId === row.id ? t("common.close") : t("editor.stepLinks")}
              onPress={() => setLinkEditorId(linkEditorId === row.id ? undefined : row.id)}
              variant="ghost"
            />
          </View>
        )}
        values={steps}
      />
      <DisclosureSection title={t("ui.details")}>
        <TextField
          markdown
          label={t("editor.description")}
          multiline
          onChangeText={setDescription}
          value={description}
        />
        <View style={styles.row}>
          <TextField
            markdown
            containerStyle={styles.rowItem}
            label={t("editor.category")}
            onChangeText={setCategory}
            value={category}
          />
          <TextField
            containerStyle={styles.rowItem}
            editable={showServings}
            keyboardType="number-pad"
            label={t("recipes.yield")}
            onChangeText={(value) =>
              setRecipeYield(sanitizeIntegerInput(value))
            }
            style={!showServings ? styles.disabledInput : undefined}
            value={recipeYield}
          />
        </View>
        {categorySuggestions.length ? (
          <View style={styles.suggestionList}>
            {categorySuggestions.map((suggestion) => (
              <Pressable
                key={suggestion.id}
                accessibilityLabel={suggestion.label}
                accessibilityRole="button"
                onPress={() => setCategory(suggestion.id)}
                style={({ pressed }) => [
                  styles.suggestionChip,
                  {
                    backgroundColor: colors.chip,
                    borderColor: colors.border,
                    opacity: pressed ? 0.76 : 1,
                  },
                ]}
              >
                <AppText markdown variant="caption">
                  {suggestion.label}
                </AppText>
              </Pressable>
            ))}
          </View>
        ) : null}
        <Pressable
          accessibilityLabel={t("editor.showServings")}
          accessibilityRole="switch"
          accessibilityState={{ checked: showServings }}
          onPress={() => setShowServings((current) => !current)}
          style={({ pressed }) => [
            styles.switchRow,
            {
              backgroundColor: colors.surfaceGlassStrong,
              borderColor: colors.border,
              opacity: pressed ? 0.76 : 1,
            },
          ]}
        >
          <View style={styles.switchText}>
            <AppText variant="label">{t("editor.showServings")}</AppText>
            <AppText muted variant="caption">
              {t("editor.showServingsHelp")}
            </AppText>
          </View>
          <Switch
            onValueChange={setShowServings}
            thumbColor={
              Platform.OS === "android"
                ? showServings
                  ? colors.primary
                  : colors.textMuted
                : undefined
            }
            trackColor={{
              false: colors.border,
              true: Platform.OS === "android" ? colors.chip : colors.primary,
            }}
            value={showServings}
          />
        </Pressable>
        <View style={styles.row}>
          <TextField
            containerStyle={styles.rowItem}
            keyboardType="number-pad"
            label={t("editor.prepMinutes")}
            onChangeText={(value) =>
              setPrepMinutes(sanitizeIntegerInput(value))
            }
            value={prepMinutes}
          />
          <TextField
            containerStyle={styles.rowItem}
            keyboardType="number-pad"
            label={t("editor.cookMinutes")}
            onChangeText={(value) =>
              setCookMinutes(sanitizeIntegerInput(value))
            }
            value={cookMinutes}
          />
        </View>
        <TextField
          keyboardType="number-pad"
          label={t("editor.totalMinutes")}
          onChangeText={(value) => setTotalMinutes(sanitizeIntegerInput(value))}
          value={totalMinutes}
        />
      </DisclosureSection>
      <DisclosureSection title={t("ui.optional")}>
        {showSourceFields ? (
          <View style={styles.lineList}>
            <TextField
              markdown
              label={t("editor.sourceName")}
              onChangeText={setSourceName}
              placeholder={t("editor.sourceNamePlaceholder")}
              value={sourceName}
            />
            <TextField
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              label={t("editor.sourceUrl")}
              onChangeText={setSourceUrl}
              value={sourceUrl}
            />
          </View>
        ) : (
          <PrimaryButton
            icon={Link}
            label={t("editor.addSource")}
            onPress={() => setShowSourceFields(true)}
            variant="ghost"
          />
        )}
        <TextField
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          label={t("editor.photoUrl")}
          onChangeText={(url) => {
            setPhotoUrl(url);
            setPhotoLocalUri("");
          }}
          value={photoUrl}
        />
        <TextField
          markdown
          label={t("editor.keywords")}
          onChangeText={setKeywords}
          value={keywords}
        />
        {keywordSuggestions.length ? (
          <View style={styles.suggestionList}>
            {keywordSuggestions.map((suggestion) => (
              <Pressable
                key={suggestion}
                accessibilityLabel={suggestion}
                accessibilityRole="button"
                onPress={() =>
                  setKeywords((currentKeywords) =>
                    applyKeywordSuggestion(currentKeywords, suggestion),
                  )
                }
                style={({ pressed }) => [
                  styles.suggestionChip,
                  {
                    backgroundColor: colors.chip,
                    borderColor: colors.border,
                    opacity: pressed ? 0.76 : 1,
                  },
                ]}
              >
                <AppText markdown variant="caption">
                  {suggestion}
                </AppText>
              </Pressable>
            ))}
          </View>
        ) : null}
        <AppText muted variant="caption">
          {t("editor.markdownHelp")}
        </AppText>
      </DisclosureSection>
      <DisclosureSection title={t("ui.nutrition")}>
        <AppText muted variant="caption">
          {t("editor.nutritionHelp")}
        </AppText>
        <View style={styles.row}>
          <TextField
            markdown
            containerStyle={styles.rowItem}
            keyboardType="default"
            label={t("editor.caloriesKcal")}
            onChangeText={setCalories}
            value={calories}
          />
          <TextField
            markdown
            containerStyle={styles.rowItem}
            keyboardType="default"
            label={t("editor.carbsGrams")}
            onChangeText={setCarbohydrates}
            value={carbohydrates}
          />
        </View>
        <View style={styles.row}>
          <TextField
            markdown
            containerStyle={styles.rowItem}
            keyboardType="default"
            label={t("editor.sugarGrams")}
            onChangeText={setSugar}
            value={sugar}
          />
          <TextField
            markdown
            containerStyle={styles.rowItem}
            keyboardType="default"
            label={t("editor.fatGrams")}
            onChangeText={setFat}
            value={fat}
          />
        </View>
        <View style={styles.row}>
          <TextField
            markdown
            containerStyle={styles.rowItem}
            keyboardType="default"
            label={t("editor.saturatedFatGrams")}
            onChangeText={setSaturatedFat}
            value={saturatedFat}
          />
          <TextField
            markdown
            containerStyle={styles.rowItem}
            keyboardType="default"
            label={t("editor.sodiumMg")}
            onChangeText={setSodium}
            value={sodium}
          />
        </View>
        <View style={styles.row}>
          <TextField
            markdown
            containerStyle={styles.rowItem}
            keyboardType="default"
            label={t("editor.fiberGrams")}
            onChangeText={setFiber}
            value={fiber}
          />
          <TextField
            markdown
            containerStyle={styles.rowItem}
            keyboardType="default"
            label={t("editor.proteinGrams")}
            onChangeText={setProtein}
            value={protein}
          />
        </View>
      </DisclosureSection>
    </Screen>
  );
}

function StepLinkPicker({ ingredients, tools, row, onChange, onAdd }: {
  ingredients: { id: number; text: string; quantity?: string; group?: string }[];
  tools: RecipeEditorRow[];
  row: StepEditorRow;
  onChange: (row: StepEditorRow) => void;
  onAdd: (kind: "ingredients" | "tools", item: { text: string; quantity?: string; group?: string }) => void;
}) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState<"ingredients" | "tools">();
  const [draft, setDraft] = useState({ text: "", quantity: "", group: "" });
  const choices = {
    ingredients: ingredients.map(({ id, text, quantity, group }) => ({
      id,
      text: text.trim() ? [ingredientLine(text, quantity ?? ""), group?.trim()].filter(Boolean).join(" · ") : "",
    })),
    tools,
  };

  return (
    <>
      {(["ingredients", "tools"] as const).map((kind) => {
        const options = choices[kind].filter((item) => item.text.trim());
        const selected = row[kind] ?? [];
        const addLabel = t(kind === "ingredients" ? "editor.addIngredient" : "editor.addTool");
        return (
          <View key={kind} style={styles.stepLinks}>
            <AppText variant="label">{t(`editor.${kind}`)}</AppText>
            {options.length ? (
              <View style={styles.suggestionList}>
                {options.map(({ id, text }) => (
                  <StepTag
                    key={id}
                    kind={kind}
                    label={text}
                    selected={selected.includes(id)}
                    onPress={() => onChange({
                      ...row,
                      [kind]: selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id],
                    })}
                  />
                ))}
              </View>
            ) : null}
            {adding === kind ? (
              <View style={styles.stepLinks}>
                <TextField
                  label={t("editor.name")}
                  value={draft.text}
                  onChangeText={(text) => setDraft((current) => ({ ...current, text }))}
                />
                {kind === "ingredients" ? (
                  <View style={styles.lineItem}>
                    <TextField
                      containerStyle={styles.lineInput}
                      label={t("editor.ingredientQuantity")}
                      value={draft.quantity}
                      onChangeText={(quantity) => setDraft((current) => ({ ...current, quantity }))}
                    />
                    <TextField
                      containerStyle={styles.lineInput}
                      label={t("editor.ingredientGroup")}
                      value={draft.group}
                      onChangeText={(group) => setDraft((current) => ({ ...current, group }))}
                    />
                  </View>
                ) : null}
                <PrimaryButton
                  compact
                  disabled={!draft.text.trim()}
                  label={t("editor.addAndLink")}
                  onPress={() => {
                    if (!draft.text.trim()) return;
                    onAdd(kind, kind === "ingredients" ? draft : { text: draft.text });
                    setAdding(undefined);
                  }}
                  variant="secondary"
                />
                <PrimaryButton compact label={t("common.cancel")} onPress={() => setAdding(undefined)} variant="ghost" />
              </View>
            ) : (
              <PrimaryButton
                compact
                icon={Plus}
                label={addLabel}
                onPress={() => {
                  setDraft({ text: "", quantity: "", group: "" });
                  setAdding(kind);
                }}
                variant="ghost"
              />
            )}
          </View>
        );
      })}
    </>
  );
}

function EditableLineList<Row extends RecipeEditorRow>({
  addLabel,
  hideHeading,
  itemLabel,
  label,
  multiline = false,
  moveDownLabel,
  moveUpLabel,
  nextId,
  onChange,
  placeholder,
  removeLabel,
  renderDetails,
  values,
}: {
  addLabel: string;
  hideHeading?: boolean;
  itemLabel: (index: number) => string;
  label: string;
  multiline?: boolean;
  moveDownLabel?: string;
  moveUpLabel?: string;
  nextId: () => number;
  onChange: (values: Row[]) => void;
  placeholder: string;
  removeLabel: string;
  renderDetails?: (row: Row, update: (row: Row) => void) => React.ReactNode;
  values: Row[];
}) {
  const blankRow = (text = "") => ({ id: nextId(), text }) as Row;

  function updateItem(index: number, value: string) {
    const row = values[index];
    const lines = isMultilinePaste(row.text, value)
      ? expandEditableListItem([row.text], 0, value)
      : [value];
    onChange(values.flatMap((item, itemIndex) => itemIndex === index
      ? [{ ...row, text: lines[0] }, ...lines.slice(1).map(blankRow)]
      : [item]));
  }

  function removeItem(index: number) {
    const nextValues = values.filter((_, itemIndex) => itemIndex !== index);
    onChange(nextValues.length ? nextValues : [blankRow()]);
  }

  function moveItem(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= values.length) return;
    const nextValues = [...values];
    const [item] = nextValues.splice(index, 1);
    nextValues.splice(nextIndex, 0, item);
    onChange(nextValues);
  }

  return (
    <View style={styles.lineList}>
      {hideHeading ? null : <AppText variant="subtitle">{label}</AppText>}
      {values.map((row, index) => (
        <View key={row.id} style={styles.stepLinks}>
          <View style={styles.lineItem}>
            <TextField
              markdown
              containerStyle={styles.lineInput}
              label={itemLabel(index)}
              hideLabel
              multiline
              onChangeText={(nextValue) => updateItem(index, nextValue)}
              placeholder={placeholder}
              style={multiline ? styles.instructionInput : styles.compactInput}
              value={row.text}
            />
            {values.length > 1 || row.text.trim() ? (
              <ActionMenu
                label={`${label}: ${index + 1}`}
                actions={[
                  ...(moveUpLabel && index > 0 ? [{ id: "up", label: moveUpLabel, onPress: () => moveItem(index, -1) }] : []),
                  ...(moveDownLabel && index < values.length - 1 ? [{ id: "down", label: moveDownLabel, onPress: () => moveItem(index, 1) }] : []),
                  { id: "delete", label: removeLabel, destructive: true, onPress: () => removeItem(index) },
                ]}
              />
            ) : null}
          </View>
          {renderDetails?.(row, (updated) => onChange(values.map((item) => item.id === row.id ? updated : item)))}
        </View>
      ))}
      <PrimaryButton icon={Plus} label={addLabel} onPress={() => onChange([...values, blankRow()])} variant="ghost" />
    </View>
  );
}

function minutesToString(value: string | null) {
  const minutes = isoDurationToMinutes(value);
  return minutes ? String(minutes) : "";
}

function sanitizeIntegerInput(value: string) {
  return value.replace(/\D/g, "");
}

function normalizeNutritionForEditor(
  nutrition?: Nutrition | Nutrition[] | null,
) {
  const node = Array.isArray(nutrition) ? nutrition[0] : nutrition;
  return {
    calories: stripNutritionUnit(node?.calories),
    carbohydrates: stripNutritionUnit(node?.carbohydrateContent),
    sugar: stripNutritionUnit(node?.sugarContent),
    fat: stripNutritionUnit(node?.fatContent),
    saturatedFat: stripNutritionUnit(node?.saturatedFatContent),
    sodium: stripNutritionUnit(node?.sodiumContent),
    fiber: stripNutritionUnit(node?.fiberContent),
    protein: stripNutritionUnit(node?.proteinContent),
  };
}

function stripNutritionUnit(value?: NutritionValue | null) {
  const normalized = normalizeNutritionInput(value);
  if (!normalized) {
    return "";
  }

  if (markdownToPlainText(normalized) !== normalized) return normalized;
  const withoutUnit = normalized.replace(/\s*(?:kcal|mg|g)\s*$/i, "").trim();
  return /^[\d,.+\-\s]+$/.test(withoutUnit) ? withoutUnit : normalized;
}

function formatNutritionValue(value: string, unit: "g" | "kcal" | "mg") {
  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }

  if (/[a-zA-Z]/.test(trimmed)) {
    return trimmed;
  }

  return `${trimmed} ${unit}`;
}

function getLocalMetaAfterPhotoChange(
  localMeta: ReturnType<typeof normalizeRecipe>["localMeta"],
  photoUrl: string,
  cachedLocalUri?: string,
) {
  const nextLocalMeta: NonNullable<
    ReturnType<typeof normalizeRecipe>["localMeta"]
  > = { ...(localMeta ?? {}) };
  delete nextLocalMeta.cachedImage;

  const cacheUri =
    cachedLocalUri || (/^file:\/\//i.test(photoUrl) ? photoUrl : undefined);
  if (cacheUri) {
    nextLocalMeta.cachedImage = cacheUri;
  }

  return Object.keys(nextLocalMeta).length ? nextLocalMeta : undefined;
}

function getLocalMetaAfterServingsVisibilityChange(
  localMeta: ReturnType<typeof normalizeRecipe>["localMeta"],
  showServings: boolean,
) {
  const nextLocalMeta: NonNullable<
    ReturnType<typeof normalizeRecipe>["localMeta"]
  > = { ...(localMeta ?? {}) };

  if (showServings) {
    delete nextLocalMeta.hideServings;
  } else {
    nextLocalMeta.hideServings = true;
    delete nextLocalMeta.servingOverride;
  }

  return Object.keys(nextLocalMeta).length ? nextLocalMeta : undefined;
}

function normalizeNutritionInput(value?: NutritionValue | null) {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "";
  }
  return value;
}

const styles = StyleSheet.create({
  photo: {
    height: "100%",
    width: "100%",
  },
  photoPreview: {
    aspectRatio: 4 / 3,
    borderRadius: 12,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  rowItem: {
    flex: 1,
    minWidth: 150,
  },
  suggestionChip: {
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  suggestionList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  compactInput: {
    minHeight: 48,
  },
  disabledInput: {
    opacity: 0.55,
  },
  instructionInput: {
    minHeight: 130,
    textAlignVertical: "top",
  },
  lineInput: {
    flex: 1,
    minWidth: 0,
  },
  lineItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  stepLinks: {
    gap: spacing.xs,
  },
  lineList: {
    gap: spacing.md,
  },
  switchRow: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
    padding: spacing.sm,
  },
  switchText: {
    flex: 1,
    gap: spacing.xxs,
    minWidth: 0,
  },
});

import { requireOptionalNativeModule } from "expo-modules-core";
import { Directory, File, Paths } from "expo-file-system";
import { randomUUID } from "expo-crypto";
import { Platform } from "react-native";
import {
  getCachedRecipeImage,
  getExternalRecipeImageSource,
  getLocalRecipeImage,
  hasRecipeImageRemovalIntent,
  withCachedRecipeImage,
} from "../recipes/recipeImageReferences";
import { normalizeRecipe, type Recipe } from "../recipes/types";
import { parseCloudLibrary, type CloudLibrary, type CloudRecipe, type CloudTransport } from "./cloudLibrary";

type CloudNative = {
  cloudAccount(): Promise<string>;
  cloudReadLibrary(account: string, destination: string): Promise<string | null>;
  cloudWriteLibrary(account: string, source: string, revision: string | null): Promise<boolean>;
  cloudUploadPhoto(account: string, source: string): Promise<string>;
  cloudDownloadPhoto(account: string, name: string, destination: string): Promise<void>;
  cloudSaveBase(contents: string, destination: string): Promise<void>;
};

export function getCloudNative() {
  if (Platform.OS !== "ios") return null;
  try {
    const native = requireOptionalNativeModule<CloudNative>("AvoCookNativeControls");
    return typeof native?.cloudAccount === "function" ? native : null;
  } catch {
    return null;
  }
}

function cleanup(file: File) {
  if (file.exists) file.delete();
}

function requestFile() {
  return new File(Paths.cache, `avocook-icloud-${randomUUID()}.json`);
}

export function cloudTransport(native: CloudNative, account: string): CloudTransport {
  return {
    async read() {
      const file = requestFile();
      try {
        const revision = await native.cloudReadLibrary(account, file.uri);
        return revision === null ? null : { revision, data: parseCloudLibrary(await file.text()) };
      } finally {
        cleanup(file);
      }
    },
    async write(data, revision) {
      const file = requestFile();
      try {
        file.write(JSON.stringify(data));
        return await native.cloudWriteLibrary(account, file.uri, revision);
      } finally {
        cleanup(file);
      }
    },
  };
}

export function cloudBaseFile() {
  return new File(Paths.document, "avocook-icloud-base-v1.json");
}

export async function readCloudBase(account: string) {
  const file = cloudBaseFile();
  if (!file.exists) return undefined;
  const stored: { account?: unknown; library?: unknown } = JSON.parse(await file.text());
  return stored.account === account ? parseCloudLibrary(JSON.stringify(stored.library)) : undefined;
}

export function saveCloudBase(native: CloudNative, account: string, library: CloudLibrary) {
  return native.cloudSaveBase(JSON.stringify({ account, library }), cloudBaseFile().uri);
}

function photoDirectory() {
  const directory = new Directory(Paths.document, "avocook-icloud-photos");
  directory.create({ idempotent: true, intermediates: true });
  return directory;
}

export async function prepareCloudRecipes(
  native: CloudNative,
  account: string,
  recipes: Recipe[],
  baseline: CloudLibrary | undefined,
  photoNames: Map<string, string>,
  active: () => boolean,
): Promise<CloudRecipe[]> {
  const result: CloudRecipe[] = [];
  const previous = new Map(baseline?.recipes.map((item) => [item.id, item]));
  for (const recipe of recipes) {
    if (!active()) throw new Error("iCloud synchronization paused");
    if (!recipe.id) continue;
    const externalImage = getExternalRecipeImageSource(recipe);
    const uri = localPhotoUri(recipe);
    let photo: string | undefined;
    if (!externalImage && !hasRecipeImageRemovalIntent(recipe) && uri.startsWith("file:")) {
      const file = new File(uri);
      if (file.exists) {
        const name = file.name;
        if (file.parentDirectory.name === "avocook-icloud-photos" && previous.get(recipe.id)?.photo === name) {
          photo = name;
        } else {
          const key = JSON.stringify([account, uri, file.modificationTime, file.size]);
          photo = photoNames.get(key) ?? await native.cloudUploadPhoto(account, uri);
          if (photoNames.size >= 256) photoNames.clear();
          photoNames.set(key, photo);
        }
      } else {
        photo = previous.get(recipe.id)?.photo;
      }
    }
    const { cachedImage: _cached, ...localMeta } = recipe.localMeta ?? {};
    result.push({
      id: recipe.id,
      photo,
      recipe: normalizeRecipe({
        ...recipe,
        localMeta,
        image: externalImage,
        imageUrl: externalImage,
        imagePlaceholderUrl: externalImage,
      }),
    });
  }
  return result.sort((left, right) => left.id.localeCompare(right.id));
}

const localPhotoUri = (recipe: Recipe) => getLocalRecipeImage(recipe) || getCachedRecipeImage(recipe);

export function hasLocalCloudPhoto(recipe: Recipe) {
  const uri = localPhotoUri(recipe);
  return uri.startsWith("file:") && new File(uri).exists;
}

export async function materializeCloudRecipe(native: CloudNative, account: string, entry: CloudRecipe) {
  if (!entry.photo) return entry.recipe;
  const file = new File(photoDirectory(), entry.photo);
  if (!file.exists) await native.cloudDownloadPhoto(account, entry.photo, file.uri);
  return withCachedRecipeImage(entry.recipe, file.uri);
}

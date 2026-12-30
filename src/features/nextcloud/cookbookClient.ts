import { base64Encode } from "../../utils/base64";
import { normalizeNextcloudUrl } from "../../utils/url";
import { logService } from "../logging/logService";
import { normalizeCookbookImageEndpointReference } from "../recipes/recipeImageReferences";
import {
  toCookbookCreateRecipe,
  normalizeRecipe,
  type Category,
  type Keyword,
  type Recipe,
  type RecipeStub
} from "../recipes/types";

export type NextcloudCredentials = {
  serverUrl: string;
  username: string;
  appPassword: string;
  userId?: string;
};

export type CookbookConfig = {
  folder?: string;
  update_interval?: number;
  print_image?: boolean;
  visibleInfoBlocks?: Record<string, boolean>;
};

type RequestOptions = RequestInit & {
  ocs?: boolean;
};

type WebDavPathStyle = "dav-files" | "webdav";

type OcsResponse<T> = {
  ocs?: {
    meta?: {
      status?: string;
      statuscode?: number;
      message?: string;
    };
    data?: T;
  };
};

export type NextcloudUser = {
  id?: string;
  displayname?: string;
  email?: string;
};

export class CookbookApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body?: unknown
  ) {
    super(message);
    this.name = "CookbookApiError";
  }
}

export class CookbookRequestTimeoutError extends Error {
  constructor(readonly timeoutMs: number) {
    super(`Nextcloud request timed out after ${timeoutMs / 1000} seconds`);
    this.name = "CookbookRequestTimeoutError";
  }
}

export const DEFAULT_IMAGE_FOLDER = "AvoCook Images";

export class CookbookClient {
  private readonly serverUrl: string;
  private readonly username: string;
  private readonly appPassword: string;
  private readonly authorization: string;
  private readonly accountKey: string;
  private webDavAuthorization: string | null;
  private webDavUserId: string | null;
  private webDavUserIdPromise: Promise<string> | null;
  private webDavPathStyle: WebDavPathStyle | null;
  private readonly _imageHeaders: Record<string, string>;
  private _imageFolder: string;
  // Go through Nextcloud's front controller directly. A pretty-URL redirect
  // can turn POST into GET, yielding a recipe list instead of the new ID.
  private apiPrefix = "/index.php";

  private static currentInstance: CookbookClient | null = null;

  static getCurrent(): CookbookClient | null {
    return CookbookClient.currentInstance;
  }

  static setCurrent(client: CookbookClient | null) {
    CookbookClient.currentInstance = client;
  }

  constructor(credentials: NextcloudCredentials, imageFolder?: string) {
    this.serverUrl = normalizeNextcloudUrl(credentials.serverUrl);
    this.username = credentials.username.trim();
    this.appPassword = credentials.appPassword.replace(/\s+/g, "");
    this.authorization = this.getAuthorizationForUsername(this.username);
    this.accountKey = JSON.stringify([this.serverUrl, credentials.userId?.trim() || this.username]);
    this.webDavAuthorization = null;
    this.webDavUserId = credentials.userId?.trim() || null;
    this.webDavUserIdPromise = null;
    this.webDavPathStyle = null;
    this._imageHeaders = { Authorization: this.authorization };
    this._imageFolder = imageFolder?.trim() || DEFAULT_IMAGE_FOLDER;
  }

  getImageFolder(): string {
    return this._imageFolder || DEFAULT_IMAGE_FOLDER;
  }

  getAccountKey(): string {
    return this.accountKey;
  }

  setImageFolder(folder: string) {
    this._imageFolder = folder.trim() || DEFAULT_IMAGE_FOLDER;
  }

  getRecipeImageUrl(id: string, size: "full" | "thumb" | "thumb16" = "thumb") {
    return `${this.serverUrl}${this.apiPrefix}/apps/cookbook/api/v1/recipes/${encodeURIComponent(
      id
    )}/image?size=${size}`;
  }

  getImageHeaders(uri: string): Record<string, string> | undefined {
    try {
      const imageUrl = new URL(uri);
      const serverUrl = new URL(this.serverUrl);
      const serverPath = serverUrl.pathname.replace(/\/$/, "");
      const imagePath = imageUrl.pathname.slice(serverPath.length);
      if (
        imageUrl.origin === serverUrl.origin &&
        !imageUrl.username && !imageUrl.password &&
        imageUrl.pathname.startsWith(`${serverPath}/`) &&
        /^\/(?:index\.php\/)?apps\/cookbook\/(?:api\/v1|webapp)\/recipes\/[^/]+\/image$/i.test(imagePath)
      ) {
        return this._imageHeaders;
      }
    } catch {
      return undefined;
    }
    return undefined;
  }

  async getCapabilities() {
    return this.request<unknown>("/ocs/v2.php/cloud/capabilities?format=json", {
      ocs: true
    });
  }

  async getCurrentUser() {
    const payload = await this.request<OcsResponse<NextcloudUser>>(
      "/ocs/v2.php/cloud/user?format=json",
      {
        ocs: true
      }
    );
    const meta = payload.ocs?.meta;
    const statusOk =
      meta?.status?.toLowerCase() === "ok" ||
      meta?.statuscode === 100 ||
      meta?.statuscode === 200;

    if (!statusOk || !payload.ocs?.data) {
      throw new CookbookApiError(
        meta?.message || "Invalid Nextcloud credentials",
        meta?.statuscode ?? 401,
        payload
      );
    }

    return payload.ocs.data;
  }

  async validateConnection() {
    try {
      const user = await this.getCurrentUser();
      await this.listRecipes();
      return user;
    } catch (userError) {
      try {
        await this.listRecipes();
        return null;
      } catch (cookbookError) {
        throw cookbookError instanceof Error ? cookbookError : userError;
      }
    }
  }

  async getApiVersion() {
    return this.request<unknown>("/apps/cookbook/api/version");
  }

  async listRecipes() {
    const recipes = await this.request<RecipeStub[]>(
      "/apps/cookbook/api/v1/recipes"
    );
    if (!Array.isArray(recipes)) throw new Error("Invalid Cookbook recipe list");
    return recipes.map((recipe) => this.normalizeRecipeImageUrls({
      ...recipe,
      id: String(recipe.id ?? recipe.recipe_id ?? "")
    }));
  }

  async getRecipe(id: string) {
    const recipe = await this.request<Recipe>(
      `/apps/cookbook/api/v1/recipes/${encodeURIComponent(id)}`
    );
    if (!recipe || typeof recipe !== "object" || Array.isArray(recipe) || typeof recipe.name !== "string" || !recipe.name.trim()) {
      throw new Error("Invalid Cookbook recipe");
    }
    const responseId = String(recipe.id ?? recipe.recipe_id ?? id);
    if (responseId !== id) throw new Error("Cookbook returned a different recipe ID");
    return normalizeRecipe(this.normalizeRecipeImageUrls({ ...recipe, id: responseId }));
  }

  async createRecipe(recipe: Recipe) {
    const result = await this.request<unknown>("/apps/cookbook/api/v1/recipes", {
      method: "POST",
      body: JSON.stringify(toCookbookCreateRecipe(recipe))
    });
    if (typeof result === "number" && Number.isSafeInteger(result) && result > 0) return result;
    if (typeof result === "string" && /^[1-9]\d*$/.test(result.trim())) return result.trim();
    const format = Array.isArray(result) ? "array" : result === null ? "null" : typeof result;
    logService.error("network", "Cookbook creation returned an unexpected response", { format });
    throw new Error(Array.isArray(result)
      ? "Cookbook returned a recipe list instead of a new recipe ID. Check Nextcloud or proxy redirects for API requests."
      : "Cookbook did not return a valid recipe ID");
  }

  async updateRecipe(recipe: Recipe) {
    if (!recipe.id) {
      throw new Error("Recipe id is required for update");
    }
    return this.request<number | string>(
      `/apps/cookbook/api/v1/recipes/${encodeURIComponent(recipe.id)}`,
      {
        method: "PUT",
        body: JSON.stringify(recipe)
      }
    );
  }

  async deleteRecipe(id: string) {
    return this.request<string>(
      `/apps/cookbook/api/v1/recipes/${encodeURIComponent(id)}`,
      {
        method: "DELETE"
      }
    );
  }

  async importRecipe(url: string) {
    const recipe = await this.request<Recipe>("/apps/cookbook/api/v1/import", {
      method: "POST",
      body: JSON.stringify({ url })
    });
    return this.normalizeRecipeImageUrls(recipe);
  }

  normalizeRecipeImageUrls<T extends Partial<Recipe>>(recipe: T): T {
    const resolveImage = (value: unknown) => {
      const resolved = this.resolveServerUrl(value);
      if (typeof resolved !== "string" || !this.getImageHeaders(resolved) || !recipe.dateModified) return resolved;
      const url = new URL(resolved);
      url.searchParams.set("v", recipe.dateModified);
      return url.toString();
    };
    return {
      ...recipe,
      image: resolveImage(recipe.image),
      imageUrl: resolveImage(recipe.imageUrl),
      imagePlaceholderUrl: resolveImage(recipe.imagePlaceholderUrl)
    };
  }

  async listCategories() {
    return this.request<Category[]>("/apps/cookbook/api/v1/categories");
  }

  async listKeywords() {
    return this.request<Keyword[]>("/apps/cookbook/api/v1/keywords");
  }

  async reindex() {
    return this.request<string>("/apps/cookbook/api/v1/reindex", {
      method: "POST"
    });
  }

  async getConfig() {
    return this.request<CookbookConfig>("/apps/cookbook/api/v1/config");
  }

  async setConfig(config: CookbookConfig) {
    return this.request<string>("/apps/cookbook/api/v1/config", {
      method: "POST",
      body: JSON.stringify(config)
    });
  }

  async getJsonWebDav<T>(path: string): Promise<T | null> {
    return (await this.getJsonWebDavVersioned<T>(path, false)).data;
  }

  /** Folder shares only; no public links or invitations are created by AvoCook. */
  async getMealPlanAccess(folder: string) {
    const path = normalizeWebDavPath(folder);
    const user = await this.getCurrentUser();
    const rows: { share_type: number; share_with?: string; share_with_displayname?: string; uid_owner?: string; displayname_owner?: string; permissions: number; path?: string; file_target?: string }[] = [];
    for (const incoming of [false, true]) {
      const payload = await this.request<OcsResponse<typeof rows>>(
        `/ocs/v2.php/apps/files_sharing/api/v1/shares?format=json&path=${encodeURIComponent(path)}&reshares=true${incoming ? "&shared_with_me=true" : ""}`,
        { ocs: true },
      );
      if (!Array.isArray(payload.ocs?.data) || ![100, 200].includes(payload.ocs?.meta?.statuscode ?? 0))
        throw new CookbookApiError("Could not read Nextcloud shares", 403);
      rows.push(...payload.ocs.data.filter((row) => {
        const target = incoming ? row.file_target || row.path : row.path;
        return !target || normalizeWebDavPath(target) === path;
      }));
    }
    const people = new Map<string, { id: string; name: string; owner: boolean; canEdit: boolean }>();
    const me = user.id || this.username;
    const owner = rows.find((row) => row.uid_owner)?.uid_owner ?? me;
    const ownerName = rows.find((row) => row.uid_owner === owner)?.displayname_owner ?? owner;
    people.set(owner, { id: owner, name: ownerName, owner: true, canEdit: true });
    for (const row of rows) {
      if (row.share_type !== 0 || !row.share_with) continue;
      const previous = people.get(row.share_with);
      people.set(row.share_with, { id: row.share_with, name: row.share_with_displayname || row.share_with, owner: row.share_with === owner, canEdit: Boolean(previous?.canEdit || (row.permissions & 2)) });
    }
    // Group/public/federated shares cannot be counted accurately from this response.
    return { people: [...people.values()], complete: rows.every((row) => row.share_type === 0) && people.has(me) };
  }

  async getJsonWebDavVersioned<T>(path: string, recoverVersion = true): Promise<{ data: T | null; etag: string | null }> {
    const read = async () => {
      let etag: string | null = null;
      const text = await this.requestWebDav(path, { method: "GET" }, (response) => {
        etag = response.headers.get("etag");
      });
      return { data: text ? JSON.parse(text) as T : null, etag };
    };

    let original: Awaited<ReturnType<typeof read>>;
    try {
      original = await read();
    } catch (error) {
      if (error instanceof CookbookApiError && error.status === 404) return { data: null, etag: null };
      throw error;
    }

    if (!recoverVersion || strongDavEtag(original.etag) || original.data === null) return original;

    // A proxy can strip or weaken the GET header while DAV exposes a strong
    // file tag. Only use that tag if it brackets a fresh read of the same version.
    try {
      const before = await this.getDavFileEtag(path);
      if (!before) return original;
      const fresh = await read();
      if (strongDavEtag(fresh.etag)) return fresh;
      const after = await this.getDavFileEtag(path);
      if (fresh.data !== null && before === after) return { data: fresh.data, etag: after };
    } catch (error) {
      logService.warn("network", "Could not recover a WebDAV file version", {
        status: error instanceof CookbookApiError ? error.status : null,
      });
    }
    return original;
  }

  private async getDavFileEtag(path: string) {
    const xml = await this.requestWebDav(path, {
      method: "PROPFIND",
      headers: { Depth: "0", "Content-Type": "application/xml" },
      body: '<d:propfind xmlns:d="DAV:"><d:prop><d:getetag/></d:prop></d:propfind>',
    });
    const blocks = [...xml.matchAll(/<(?:[\w.-]+:)?propstat\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?propstat>/gi)];
    const tags = blocks.flatMap(([, block]) => {
      if (!/<(?:[\w.-]+:)?status>\s*HTTP\/\S+\s+200\b/i.test(block)) return [];
      return [...block.matchAll(/<(?:[\w.-]+:)?getetag\b[^>]*>([^<]*)<\/(?:[\w.-]+:)?getetag>/gi)]
        .map(([, tag]) => strongDavEtag(tag.trim().replace(/&quot;|&#34;|&#x22;/gi, '"').replace(/&amp;/g, "&")));
    });
    return tags.length === 1 ? tags[0] : null;
  }

  async putJsonWebDav(path: string, data: unknown, expectedEtag?: string | null): Promise<void> {
    const body = JSON.stringify(data);
    await this.putWebDavFileWithAutoMkcol(path, body, {
      "Content-Type": "application/json",
      ...(expectedEtag === undefined ? {} : expectedEtag === null ? { "If-None-Match": "*" } : { "If-Match": expectedEtag }),
    });
  }

  async uploadRecipeImage(localUri: string) {
    const { File } = await import("expo-file-system");
    const localFile = new File(localUri);
    const remotePath = `/${this.getImageFolder()}/${getSafeRemoteImageFilename(localUri)}`;
    console.info("sync", "Recipe image upload started", {
      localUri,
      remotePath
    });
    try {
      const body = await localFile.arrayBuffer();
      await this.putWebDavFileWithAutoMkcol(remotePath, body, {
        "Content-Type": getImageMimeType(remotePath)
      });
      console.info("sync", "Recipe image upload finished", { remotePath });
    } catch (error) {
      console.error("sync", "Recipe image upload failed", {
        localUri,
        remotePath,
        error: error
      });
      throw error;
    }
    return remotePath;
  }

  async deleteCookbookRecipeImages(recipeName: string) {
    const recipeFolderPath = await this.getCookbookRecipeFolderPath(recipeName);
    await Promise.all(
      ["full.jpg", "thumb.jpg", "thumb16.jpg"].map((filename) =>
        this.deleteWebDavFile(`${recipeFolderPath}/${filename}`)
      )
    );
  }

  async deleteWebDavFile(path: string) {
    try {
      await this.requestWebDav(path, { method: "DELETE" });
    } catch (error) {
      if (!(error instanceof CookbookApiError) || error.status !== 404) {
        throw error;
      }
    }
  }

  private async request<T>(path: string, options: RequestOptions = {}) {
    try {
      return await this.requestOnce<T>(path, options);
    } catch (error) {
      // A brief loss of connectivity must not fail the whole recipe sync.
      // Writes are never replayed: the server may already have applied them.
      const transient = error instanceof CookbookApiError
        ? [502, 503, 504].includes(error.status)
        : error instanceof CookbookRequestTimeoutError || error instanceof TypeError || (error instanceof Error && error.name === "AbortError");
      if ((options.method ?? "GET").toUpperCase() !== "GET" || options.signal?.aborted || !transient) throw error;
      logService.warn("network", `Retrying GET ${path} after a transient failure`, error);
      await new Promise((resolve) => setTimeout(resolve, 400));
      if (options.signal?.aborted) throw error;
      return this.requestOnce<T>(path, options);
    }
  }

  private async requestOnce<T>(path: string, options: RequestOptions = {}) {
    const headers = new Headers(options.headers);
    headers.set("Accept", "application/json");
    headers.set("Authorization", this.authorization);
    headers.set("Cache-Control", "no-cache, no-store");

    if (options.ocs) {
      headers.set("OCS-APIRequest", "true");
    }

    if (options.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const controller = new AbortController();
    const timeoutMs = (options.method ?? "GET").toUpperCase() === "GET" ? 30000 : 15000;
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    const abort = () => controller.abort();
    options.signal?.addEventListener("abort", abort, { once: true });
    if (options.signal?.aborted) controller.abort();
    const signal = controller.signal;

    try {
      logService.network(`HTTP ${options.method || "GET"} ${path}`, { serverUrl: this.serverUrl });
      const prefix = options.ocs ? "" : this.apiPrefix;
      let response = await fetch(`${this.serverUrl}${prefix}${path}`, {
        ...options,
        cache: "no-store",
        credentials: "omit",
        headers,
        signal
      });

      if (response.status === 404 && !this.serverUrl.endsWith("index.php")) {
        const fallbackPrefix = prefix ? "" : "/index.php";
        logService.network(`Fallback HTTP ${options.method || "GET"} ${fallbackPrefix}${path}`);
        const fallbackResponse = await fetch(`${this.serverUrl}${fallbackPrefix}${path}`, {
          ...options,
          cache: "no-store",
          credentials: "omit",
          headers,
          signal
        });
        if (fallbackResponse.status !== 404) {
          response = fallbackResponse;
          if (!options.ocs && fallbackResponse.ok) this.apiPrefix = fallbackPrefix;
        }
      }

      const contentType = response.headers.get("content-type") ?? "";
      const payload = contentType.includes("application/json")
        ? await safeJson(response)
        : await response.text();

      if (!response.ok) {
        const errorBody = summarizeHttpError(response, payload);
        logService.error("network", `HTTP Response Error ${response.status} for ${path}`, { payload: errorBody });
        throw new CookbookApiError(
          `Cookbook API returned ${response.status}`,
          response.status,
          errorBody
        );
      }

      if (contentType.includes("text/html") ||
          (typeof payload === "string" && /^\s*</.test(payload))) {
        throw new CookbookApiError("Nextcloud returned a web page instead of an API response", response.status);
      }

      logService.network(`HTTP ${response.status} OK for ${path}`);
      return payload as T;
    } catch (err) {
      // Expo on Android can report cancellation as a generic CodedError,
      // rather than AbortError. Identify our timeout from the timer itself.
      const error = timedOut && !options.signal?.aborted
        ? new CookbookRequestTimeoutError(timeoutMs)
        : err;
      logService.error("network", `Fetch failed for ${path}`, error);
      throw error;
    } finally {
      clearTimeout(timeout);
      options.signal?.removeEventListener("abort", abort);
    }
  }

  private async rawRequest(
    path: string,
    options: RequestOptions = {},
    authorization = this.authorization,
    onResponse?: (response: Response) => void
  ) {
    const headers = new Headers(options.headers);
    headers.set("Authorization", authorization);
    headers.set("Cache-Control", "no-cache, no-store");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const abort = () => controller.abort();
    options.signal?.addEventListener("abort", abort, { once: true });
    if (options.signal?.aborted) controller.abort();
    const signal = controller.signal;

    try {
      const response = await fetch(`${this.serverUrl}${path}`, {
        ...options,
        cache: "no-store",
        credentials: "omit",
        headers,
        signal
      });

      const body = await response.text();
      if (!response.ok) {
        throw new CookbookApiError(
          `Nextcloud returned ${response.status}`,
          response.status,
          summarizeHttpError(response, body)
        );
      }

      // Nextcloud/proxies can label empty WebDAV creation/deletion responses
      // as text/html. Those are successful writes, not redirected login pages.
      const emptyWriteResponse =
        ["PUT", "MKCOL", "DELETE"].includes(options.method ?? "GET") &&
        [201, 204].includes(response.status) &&
        !body.trim();
      if (!emptyWriteResponse && (
        response.headers.get("content-type")?.toLowerCase().includes("text/html") ||
        /^\s*<(?:!doctype html|html)\b/i.test(body)
      )) {
        throw new CookbookApiError("Nextcloud returned a web page instead of a WebDAV response", response.status);
      }
      onResponse?.(response);
      return body;
    } finally {
      clearTimeout(timeout);
      options.signal?.removeEventListener("abort", abort);
    }
  }

  private async ensureWebDavDirectory(path: string) {
    try {
      await this.requestWebDav(path, { method: "MKCOL" });
    } catch (error) {
      if (!(error instanceof CookbookApiError) || error.status !== 405) {
        throw error;
      }
    }
  }

  private async putWebDavFileWithAutoMkcol(
    path: string,
    body: BodyInit,
    headers: HeadersInit
  ) {
    try {
      await this.requestWebDav(path, {
        method: "PUT",
        body,
        headers: {
          ...headers,
          "X-NC-WebDAV-AutoMkcol": "1"
        }
      });
      return;
    } catch (error) {
      if (!isMissingWebDavParentError(error)) {
        throw error;
      }

      console.warn(
        "sync",
        "WebDAV auto directory creation failed; trying explicit MKCOL",
        {
          path,
          status: error.status
        }
      );
    }

    await this.ensureWebDavDirectory(getWebDavParentPath(path));
    await this.requestWebDav(path, {
      method: "PUT",
      body,
      headers
    });
  }

  private async getCookbookRecipeFolderPath(recipeName: string) {
    const config = await this.getConfig().catch(
      (): Partial<CookbookConfig> => ({})
    );
    const cookbookFolder = normalizeWebDavPath(config.folder || "/Recipes");
    return `${cookbookFolder}/${getSafeCookbookRecipeFolderName(recipeName)}`;
  }

  private async requestWebDav(path: string, options: RequestOptions = {}, onResponse?: (response: Response) => void) {
    let lastError: unknown;
    const styles = this.getWebDavPathStyles();

    for (let styleIndex = 0; styleIndex < styles.length; styleIndex += 1) {
      const style = styles[styleIndex];
      const webDavPath = await this.getWebDavPath(path, style);
      const authorizations = this.getKnownWebDavAuthorizations();
      const triedAuthorizations = new Set<string>();
      let shouldResolveUserAuth = true;

      for (let index = 0; index < authorizations.length; index += 1) {
        const authorization = authorizations[index];
        if (triedAuthorizations.has(authorization)) {
          continue;
        }
        triedAuthorizations.add(authorization);

        try {
          const response = await this.rawRequest(
            webDavPath,
            options,
            authorization,
            onResponse
          );
          this.webDavPathStyle = style;
          this.webDavAuthorization = authorization;
          return response;
        } catch (error) {
          if (error instanceof CookbookApiError && error.status === 401) {
            lastError = error;
            if (shouldResolveUserAuth) {
              shouldResolveUserAuth = false;
              const resolvedAuthorization =
                await this.getResolvedUserWebDavAuthorization();
              if (
                resolvedAuthorization &&
                !triedAuthorizations.has(resolvedAuthorization)
              ) {
                console.warn(
                  "sync",
                  "WebDAV auth rejected login; retrying with resolved user id",
                  {
                    path,
                    method: options.method,
                    endpoint: style
                  }
                );
                authorizations.push(resolvedAuthorization);
                continue;
              }
            }
            break;
          }

          if (error instanceof CookbookApiError && error.status === 404) {
            lastError = error;
            break;
          }

          if (error instanceof CookbookApiError && error.status === 405) {
            this.webDavPathStyle = style;
            this.webDavAuthorization = authorization;
          }

          throw error;
        }
      }

      const hasFallbackEndpoint = styleIndex < styles.length - 1;
      console.warn(
        "sync",
        hasFallbackEndpoint
          ? "WebDAV request failed; trying fallback endpoint"
          : "WebDAV request failed",
        {
          path,
          method: options.method,
          status: lastError instanceof CookbookApiError ? lastError.status : null,
          endpoint: style
        }
      );
    }

    throw lastError instanceof Error
      ? lastError
      : new CookbookApiError("Nextcloud WebDAV request failed", 0);
  }

  private getWebDavPathStyles(): WebDavPathStyle[] {
    if (!this.webDavPathStyle) {
      return ["dav-files", "webdav"];
    }

    return this.webDavPathStyle === "dav-files"
      ? ["dav-files", "webdav"]
      : ["webdav", "dav-files"];
  }

  private async getWebDavPath(path: string, style: WebDavPathStyle) {
    const encodedPath = normalizeWebDavPath(path)
      .split("/")
      .filter(Boolean)
      .map(encodeURIComponent)
      .join("/");

    if (style === "webdav") {
      return `/remote.php/webdav/${encodedPath}`;
    }

    const webDavUserId = await this.getWebDavUserId();
    return `/remote.php/dav/files/${encodeURIComponent(webDavUserId)}/${encodedPath}`;
  }

  private async getWebDavUserId() {
    if (this.webDavUserId) {
      return this.webDavUserId;
    }

    this.webDavUserIdPromise ??= this.resolveWebDavUserId().finally(() => {
      this.webDavUserIdPromise = null;
    });
    return this.webDavUserIdPromise;
  }

  private getKnownWebDavAuthorizations() {
    return Array.from(
      new Set([this.webDavAuthorization, this.authorization].filter(Boolean))
    ) as string[];
  }

  private async getResolvedUserWebDavAuthorization() {
    const webDavUserId = await this.getWebDavUserId();
    const authorization = this.getAuthorizationForUsername(webDavUserId);
    return authorization === this.authorization ? null : authorization;
  }

  private getAuthorizationForUsername(username: string) {
    return `Basic ${base64Encode(`${username}:${this.appPassword}`)}`;
  }

  private async resolveWebDavUserId() {
    try {
      const user = await this.getCurrentUser();
      this.webDavUserId = user.id?.trim() || this.username;
    } catch {
      return this.username;
    }

    return this.webDavUserId;
  }

  private resolveServerUrl(value: unknown) {
    if (typeof value !== "string" || !value) {
      return value;
    }

    if (/(?:^|\/)apps\/cookbook\/(?:webapp|api\/v1)\/recipes\/[^/]+\/image(?:[?#]|$)/i.test(value)) {
      let resolved = value;
      if (value.startsWith("/apps/cookbook/")) {
        resolved = `${this.serverUrl}${this.apiPrefix}${value}`;
      } else if (value.startsWith("/") && !value.startsWith("//")) {
        resolved = new URL(value, this.serverUrl).toString();
      }
      if (this.getImageHeaders(resolved)) {
        resolved = resolved.replace("/apps/cookbook/webapp/", "/apps/cookbook/api/v1/");
      }
      return normalizeCookbookImageEndpointReference(resolved);
    }

    return value;
  }
}

function strongDavEtag(value: string | null) {
  return value && /^"[\x21\x23-\x7e\x80-\xff]*"$/.test(value) ? value : null;
}

function summarizeHttpError(response: Response, body: unknown) {
  if (typeof body !== "string" ||
      !(response.headers.get("content-type")?.toLowerCase().includes("text/html") || /^\s*<(?:!doctype html|html)\b/i.test(body))) {
    return body;
  }
  const candidate = response.headers.get("x-request-id") ?? body.match(/Request ID:\s*([\w-]{4,128})/i)?.[1];
  const requestId = candidate && /^[\w-]{4,128}$/.test(candidate) ? candidate : undefined;
  return { format: "html", ...(requestId ? { requestId } : {}) };
}

function normalizeWebDavPath(path: string) {
  const normalized = path.trim().replace(/^\/+|\/+$/g, "");
  if (normalized.split("/").some((segment) => segment === "." || segment === "..")) {
    throw new Error("Invalid Nextcloud file path");
  }
  return normalized ? `/${normalized}` : "";
}

function getWebDavParentPath(path: string) {
  const normalized = normalizeWebDavPath(path);
  const parentPath = normalized.split("/").slice(0, -1).join("/");
  return parentPath || "/";
}

function isMissingWebDavParentError(
  error: unknown
): error is CookbookApiError {
  return (
    error instanceof CookbookApiError &&
    (error.status === 404 || error.status === 409)
  );
}

function getSafeRemoteImageFilename(uri: string) {
  const withoutQuery = uri.split("?")[0] ?? uri;
  let rawName = withoutQuery.split("/").pop() || "image.jpg";
  try {
    rawName = decodeURIComponent(rawName);
  } catch {
  }
  const safeName = rawName
    .replace(/[^a-z0-9._-]+/gi, "-")
    .replace(/^-+|-+$/g, "");
  const extension = getImageExtension(safeName);
  const baseName = safeName.replace(/\.[^.]+$/, "") || "image";
  return `${baseName}.${extension}`;
}

function getSafeCookbookRecipeFolderName(recipeName: string) {
  const safeName = recipeName.replace(/[\\/:?!"'|&^#]/g, "_");
  if (!safeName || safeName === "." || safeName === "..") {
    throw new Error("Invalid Cookbook recipe folder name");
  }
  return safeName.length > 100 ? `${safeName.slice(0, 97)}___` : safeName;
}

function getImageExtension(value: string) {
  const extension = value.split(".").pop()?.toLowerCase();
  if (extension && ["jpg", "jpeg", "png", "webp", "heic"].includes(extension)) {
    return extension === "jpeg" ? "jpg" : extension;
  }
  return "jpg";
}

function getImageMimeType(value: string) {
  switch (getImageExtension(value)) {
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "heic":
      return "image/heic";
    default:
      return "image/jpeg";
  }
}

async function safeJson(response: Response) {
  const text = await response.text();
  if (!text) {
    return null;
  }
  return JSON.parse(text) as unknown;
}

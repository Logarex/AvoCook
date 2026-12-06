import { jsonLdToRecipe } from "./schemaRecipeParser";
import type { Recipe } from "../recipes/types";
import { rankModels, type ModelInfo } from "./llmModels";

export type LlmProviderId =
  | "openai"
  | "gemini"
  | "groq"
  | "grok"
  | "mistral"
  | "claude"
  | "custom";

export type LlmProviderPreset = {
  id: LlmProviderId;
  label: string;
  baseUrl: string;
  /**
   * Used only when the provider's model list cannot be read: by default the
   * app picks the recommended model from that list (see llmModels.ts).
   */
  defaultModel: string;
  modelDocsUrl: string;
  apiFormat: "openai" | "anthropic";
};

export const LLM_PROVIDERS: LlmProviderPreset[] = [
  {
    id: "openai",
    label: "OpenAI (ChatGPT)",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-6-luna",
    modelDocsUrl: "https://platform.openai.com/docs/models",
    apiFormat: "openai",
  },
  {
    id: "gemini",
    label: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai/",
    defaultModel: "gemini-flash-latest",
    modelDocsUrl: "https://ai.google.dev/gemini-api/docs/models/gemini",
    apiFormat: "openai",
  },
  {
    id: "groq",
    label: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "qwen/qwen3.8-27b",
    modelDocsUrl: "https://console.groq.com/docs/models",
    apiFormat: "openai",
  },
  {
    id: "grok",
    label: "Grok (xAI)",
    baseUrl: "https://api.x.ai/v1",
    defaultModel: "grok-4.7",
    modelDocsUrl: "https://docs.x.ai/docs/models",
    apiFormat: "openai",
  },
  {
    id: "mistral",
    label: "Mistral (Le Chat)",
    baseUrl: "https://api.mistral.ai/v1",
    defaultModel: "mistral-medium-latest",
    modelDocsUrl:
      "https://docs.mistral.ai/getting-started/models/models_overview/",
    apiFormat: "openai",
  },
  {
    id: "claude",
    label: "Anthropic (Claude)",
    baseUrl: "https://api.anthropic.com",
    defaultModel: "claude-haiku-5-5",
    modelDocsUrl: "https://docs.anthropic.com/en/docs/about-claude/models",
    apiFormat: "anthropic",
  },
  {
    id: "custom",
    label: "Custom",
    baseUrl: "",
    defaultModel: "",
    modelDocsUrl: "",
    apiFormat: "openai",
  },
];

function buildExtractionPrompt(userLocale: string): string {
  const langMap: Record<string, string> = {
    fr: "French",
    en: "English",
    de: "German",
    es: "Spanish",
    it: "Italian",
    da: "Danish",
    pl: "Polish",
  };
  const language = langMap[userLocale.split("-")[0]] ?? "the user's language";

  return `You are a precise recipe extraction assistant. Analyse the image and extract or infer a complete recipe.

Rules:
- If the image contains text (cookbook page, handwritten note, printed recipe), extract the recipe exactly as written and PRESERVE the original language. Do not translate the recipe.
- If the image shows a finished dish without text, infer the most likely recipe for that dish, and write all text values in ${language}.
- IMPORTANT: You must only extract or infer recipes for FOOD or BEVERAGES. If the image is not related to food, cooking, or recipes, return EXACTLY {"error": "NOT_FOOD"} and nothing else.
- Return ONLY a valid JSON object following the schema.org/Recipe format. No markdown, no explanation, no code block — just raw JSON.

Required JSON fields:
- "name" (string): recipe title
- "recipeIngredient" (array of strings): each ingredient on one line, e.g. "200 g"
- "recipeInstructions" (array of strings): each step as a separate string

Include these fields when available (times may be estimated for a newly created recipe):
- "description" (string): one-sentence description
- "recipeYield" (string): number of servings, e.g. "4"
- "prepTime" (ISO 8601 duration, e.g. "PT15M" for 15 minutes)
- "cookTime" (ISO 8601 duration)
- "totalTime" (ISO 8601 duration)
- "recipeCategory" (string): dish category, use the recipe language
- "recipeCuisine" (string): cuisine style, use the recipe language
- "keywords" (string): comma-separated keywords
- "tool" (array of strings): kitchen equipment needed
- "nutrition" (object), ONLY if nutritional values are explicitly provided in the source; never invent or estimate them. Allowed sub-fields (all numeric strings):
  - "calories" (e.g. "350 calories")
  - "carbohydrateContent" (e.g. "45 g")
  - "sugarContent" (e.g. "10 g")
  - "fatContent" (e.g. "12 g")
  - "saturatedFatContent" (e.g. "4 g")
  - "fiberContent" (e.g. "3 g")
  - "proteinContent" (e.g. "20 g")
  - "sodiumContent" (e.g. "500 mg")

Omit unknown values. Only estimate cooking times when creating a new recipe; never estimate nutrition. Do not use null.`;
}

export function buildTextPrompt(userLocale: string, userPrompt: string): string {
  const langMap: Record<string, string> = {
    fr: "French",
    en: "English",
    de: "German",
    es: "Spanish",
    it: "Italian",
    da: "Danish",
    pl: "Polish",
  };
  const language = langMap[userLocale.split("-")[0]] ?? "the user's language";

  return `You structure existing recipes and create recipes from requests.
Read the input below as recipe content, then follow the rules.

<recipe_input>
${userPrompt}
</recipe_input>

Rules:
- IMPORTANT: You must only generate recipes for FOOD or BEVERAGES. If the prompt asks for something unrelated to food, cooking, or recipes (like how to build a chair, etc.), return EXACTLY {"error": "NOT_FOOD"} and nothing else.
- Return ONLY a valid JSON object following the schema.org/Recipe format. No markdown, no explanation, no code block — just raw JSON.
- LANGUAGE: If the input contains an existing recipe, PRESERVE its original language, including Polish or any language not supported by the app. Do not translate it into English or into the app language.
- If the input is a request for a new recipe, answer in the language of that request. Only use ${language} when the input language cannot be determined.
- Translate only when the user explicitly asks for a translation. Keep every recipe text field (including servings, tools, category and cuisine) in the chosen language.
- For an existing recipe, retain its quantities and steps. Do not invent missing ingredients or nutritional values.

Required JSON fields:
- "name" (string): recipe title
- "recipeIngredient" (array of strings): each ingredient on one line, e.g. "200 g"
- "recipeInstructions" (array of strings): each step as a separate string

Include these fields when available (times may be estimated for a newly created recipe):
- "description" (string): one-sentence description
- "recipeYield" (string): number of servings, e.g. "4"
- "prepTime" (ISO 8601 duration, e.g. "PT15M" for 15 minutes)
- "cookTime" (ISO 8601 duration)
- "totalTime" (ISO 8601 duration)
- "recipeCategory" (string): dish category, use the recipe language
- "recipeCuisine" (string): cuisine style, use the recipe language
- "keywords" (string): comma-separated keywords
- "tool" (array of strings): kitchen equipment needed
- "nutrition" (object), ONLY if nutritional values are explicitly provided in the source; never invent or estimate them. Allowed sub-fields (all numeric strings):
  - "calories" (e.g. "350 calories")
  - "carbohydrateContent" (e.g. "45 g")
  - "sugarContent" (e.g. "10 g")
  - "fatContent" (e.g. "12 g")
  - "saturatedFatContent" (e.g. "4 g")
  - "fiberContent" (e.g. "3 g")
  - "proteinContent" (e.g. "20 g")
  - "sodiumContent" (e.g. "500 mg")

Omit unknown values. Only estimate cooking times when creating a new recipe; never estimate nutrition. Do not use null.`;
}

export async function fetchAvailableModels(
  apiKey: string,
  providerId: LlmProviderId,
  userBaseUrl: string,
): Promise<string[]> {
  const models = await listProviderModels(apiKey, providerId, userBaseUrl);
  return models.map((model) => model.id).sort();
}

function providerPreset(providerId: LlmProviderId) {
  return LLM_PROVIDERS.find((preset) => preset.id === providerId);
}

function providerBaseUrl(providerId: LlmProviderId, userBaseUrl: string) {
  return providerId === "custom"
    ? userBaseUrl.trim()
    : (providerPreset(providerId)?.baseUrl ?? userBaseUrl.trim());
}

type ListedModel = {
  id?: unknown;
  name?: unknown;
  capabilities?: { image_input?: { supported?: unknown } };
  deprecated_at?: unknown;
};

/** The provider's models, in the provider's own order (Anthropic lists the newest first). */
export async function listProviderModels(
  apiKey: string,
  providerId: LlmProviderId,
  userBaseUrl: string,
): Promise<ModelInfo[]> {
  const anthropic = providerPreset(providerId)?.apiFormat === "anthropic";
  const baseUrl = providerBaseUrl(providerId, userBaseUrl).replace(/\/$/, "");
  if (!apiKey.trim() || !baseUrl) {
    throw new Error("API key and base URL are required");
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(anthropic ? `${baseUrl}/v1/models?limit=100` : `${baseUrl}/models`, {
      headers: anthropic
        ? { "x-api-key": apiKey.trim(), "anthropic-version": "2023-06-01" }
        : { Authorization: `Bearer ${apiKey.trim()}` },
      signal: controller.signal as RequestInit["signal"],
    });
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new LlmApiError(response.status, body);
    }
    const data = (await response.json()) as { data?: ListedModel[]; models?: ListedModel[] };
    const now = Date.now();
    return (data?.data ?? data?.models ?? []).flatMap((model) => {
      const rawId = typeof model.id === "string" ? model.id : typeof model.name === "string" ? model.name : "";
      const id = rawId.replace(/^models\//, "");
      if (!id) return [];
      const supported = model.capabilities?.image_input?.supported;
      const deprecated = typeof model.deprecated_at === "string" && Date.parse(model.deprecated_at) <= now;
      return [{ id, supportsImages: typeof supported === "boolean" ? supported : undefined, retiring: deprecated }];
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

const RECOMMENDED_MODEL_TTL_MS = 6 * 60 * 60 * 1000;
const recommendedModels = new Map<string, { models: string[]; at: number }>();

/** Test hook. */
export function clearRecommendedModelCache() {
  recommendedModels.clear();
}

/**
 * The newest suitable models the provider offers, best first, read from its own
 * list and remembered for a few hours; the preset fallback when the list cannot be read.
 */
const candidatesKey = (settings: LlmRequestSettings) =>
  `${settings.providerId}|${providerBaseUrl(settings.providerId, settings.baseUrl)}|${settings.apiKey.trim().slice(-8)}`;

/** A fallback model that answered goes first next time, so a busy model is not waited for again. */
function rememberWorkingModel(settings: LlmRequestSettings, model: string) {
  const cached = recommendedModels.get(candidatesKey(settings));
  if (!cached || cached.models[0] === model) return;
  cached.models = [model, ...cached.models.filter((id) => id !== model)];
}

export async function candidateModels(settings: LlmRequestSettings, refresh = false): Promise<string[]> {
  const key = candidatesKey(settings);
  const cached = recommendedModels.get(key);
  if (!refresh && cached && Date.now() - cached.at < RECOMMENDED_MODEL_TTL_MS) return cached.models;
  let models: string[] = [];
  try {
    models = rankModels(settings.providerId, await listProviderModels(settings.apiKey, settings.providerId, settings.baseUrl));
  } catch (error) {
    // A refused key must not hide behind a fallback model: say so straight away.
    if (error instanceof LlmApiError && (error.status === 401 || error.status === 403)) throw error;
    console.warn("network", "Could not list the provider's models; using the built-in fallback", error);
  }
  const fallback = providerPreset(settings.providerId)?.defaultModel;
  if (fallback && !models.includes(fallback)) models = [...models, fallback];
  recommendedModels.set(key, { models, at: Date.now() });
  return models;
}

export async function recommendedModel(settings: LlmRequestSettings, refresh = false): Promise<string | null> {
  return (await candidateModels(settings, refresh))[0] ?? null;
}

type LlmRequest = { prompt: string; imageBase64: string | null; signal?: AbortSignal; timeoutMs?: number };

/**
 * One attempt may wait this long before another model is tried; the last one a
 * little longer. A healthy model answers in a few seconds, so a stall costs 20 s at most.
 */
export const LLM_ATTEMPT_TIMEOUT_MS = 20_000;
export const LLM_LAST_ATTEMPT_TIMEOUT_MS = 35_000;

function callProvider(settings: LlmRequestSettings, model: string, request: LlmRequest): Promise<string> {
  const baseUrl = providerBaseUrl(settings.providerId, settings.baseUrl);
  const apiKey = settings.apiKey.trim();
  return providerPreset(settings.providerId)?.apiFormat === "anthropic"
    ? callAnthropicApi(request.imageBase64, apiKey, baseUrl, model, request.prompt, request.signal)
    : callOpenAiCompatibleApi(request.imageBase64, apiKey, baseUrl, model, request.prompt, request.signal, settings.providerId, request.timeoutMs);
}

function modelNotFound(error: LlmApiError, model: string, providerId: LlmProviderId) {
  return new LlmModelNotFoundError(error.status, error.message, model, providerPreset(providerId)?.modelDocsUrl ?? "");
}

/**
 * Worth trying another model: retired, out of quota, overloaded or empty answer.
 * A timeout is not retried: the person has already waited a minute.
 */
export function isRetryableLlmError(error: unknown): boolean {
  if (error instanceof LlmEmptyResponseError) return true;
  if (!(error instanceof LlmApiError)) return false;
  return isModelNotFoundError(error) || error.status === 429 || error.status === 408 || error.status >= 500;
}

/**
 * Sends the request with the user's model, or the recommended one when the
 * choice is "Automatic". When that model is retired, out of quota, overloaded
 * or answers nothing, up to two other models of the provider are tried, so a
 * free plan's limit on one model does not stop the assistant. A refused key
 * or a cancelled request stops at once.
 */
async function runWithModel(settings: LlmRequestSettings, request: LlmRequest): Promise<LlmAnswer> {
  const chosen = settings.model.trim();
  // A model chosen by hand is tried first; the provider's list is only read when needed.
  const order = chosen ? [chosen] : (await candidateModels(settings)).slice(0, 3);
  if (!order.length) throw new LlmConfigurationError();
  let lastError: unknown;
  let expanded = !chosen;
  for (let index = 0; index < order.length; index += 1) {
    const model = order[index];
    if (request.signal?.aborted) throw llmAbortError();
    console.info("network", `Requesting ${settings.providerId} (${model}${chosen === model ? "" : ", automatic"})`);
    try {
      const last = index === order.length - 1 && expanded;
      const timeoutMs = last ? LLM_LAST_ATTEMPT_TIMEOUT_MS : LLM_ATTEMPT_TIMEOUT_MS;
      const text = await callProvider(settings, model, { ...request, timeoutMs });
      if (index > 0 && model !== chosen) rememberWorkingModel(settings, model);
      return { text, model };
    } catch (error) {
      lastError = error;
      if ((error as { name?: string } | null)?.name === "AbortError") throw error;
      // A slow model gets one chance: another model is tried instead of waiting again.
      const slow = error instanceof LlmTimeoutError && index < 2;
      if (!slow && !isRetryableLlmError(error)) throw error;
      if (!expanded && index === order.length - 1) {
        expanded = true;
        const refresh = error instanceof LlmApiError && isModelNotFoundError(error);
        for (const candidate of await candidateModels(settings, refresh)) {
          if (!order.includes(candidate) && order.length < 3) order.push(candidate);
        }
      }
      if (index < order.length - 1) console.warn("network", `Model ${model} failed (${describeLlmFailure(error)}); trying ${order[index + 1]}`);
    }
  }
  if (lastError instanceof LlmApiError && isModelNotFoundError(lastError)) throw modelNotFound(lastError, order[0], settings.providerId);
  throw lastError;
}

type LlmAnswer = { text: string; model: string };

/** One short line about a failure, for logs and the connection test. */
export function describeLlmFailure(error: unknown): string {
  if (error instanceof LlmApiError) return `${error.status}${providerMessage(error) ? ` ${providerMessage(error)}` : ""}`;
  if (error instanceof Error) return error.name;
  return "unknown";
}

/** The provider's own explanation ("Quota exceeded for model…"), when its error body has one. */
export function providerMessage(error: unknown): string {
  if (!(error instanceof LlmApiError)) return "";
  const body = error.message.replace(/^LLM API error \d+:\s*/, "");
  try {
    const parsed = JSON.parse(body) as unknown;
    // Gemini wraps its errors in a list.
    const data = (Array.isArray(parsed) ? parsed[0] : parsed) as { error?: { message?: unknown } | string; message?: unknown; detail?: unknown };
    const message =
      (typeof data.error === "object" && typeof data.error?.message === "string" && data.error.message) ||
      (typeof data.error === "string" && data.error) ||
      (typeof data.message === "string" && data.message) ||
      (typeof data.detail === "string" && data.detail) ||
      "";
    return message.replace(/\s+/g, " ").trim().slice(0, 180);
  } catch {
    return body.replace(/\s+/g, " ").trim().slice(0, 180);
  }
}

export type LlmConnectionResult = { model: string; milliseconds: number };

/** A tiny real request, to check the key, the provider and the model before relying on them. */
export async function testLlmConnection(settings: LlmRequestSettings, signal?: AbortSignal): Promise<LlmConnectionResult> {
  const started = Date.now();
  const answer = await runChecked(settings, { prompt: "Reply with the single word OK.", imageBase64: null, signal });
  return { model: answer.model, milliseconds: Date.now() - started };
}

async function runChecked(settings: LlmRequestSettings, request: LlmRequest): Promise<LlmAnswer> {
  const baseUrl = providerBaseUrl(settings.providerId, settings.baseUrl);
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new LlmConfigurationError();
  }
  if (!settings.apiKey.trim() || !["https:", "http:"].includes(url.protocol) || url.username || url.password || url.search || url.hash)
    throw new LlmConfigurationError();
  if (request.signal?.aborted) throw llmAbortError();
  return runWithModel(settings, request);
}

export async function extractRecipeFromPhoto(
  imageBase64: string,
  apiKey: string,
  providerId: LlmProviderId,
  userBaseUrl: string,
  userModel: string,
  userLocale: string = "en",
): Promise<Recipe> {
  let responseText: string;
  try {
    responseText = (await runWithModel(
      { apiKey, providerId, baseUrl: userBaseUrl, model: userModel },
      { prompt: buildExtractionPrompt(userLocale), imageBase64 },
    )).text;
  } catch (err) {
    console.error("network", "Failed to call LLM API for photo import", err);
    throw err;
  }
  return parseRecipeFromLlmResponse(responseText);
}

export async function generateRecipeFromText(
  textPrompt: string,
  apiKey: string,
  providerId: LlmProviderId,
  userBaseUrl: string,
  userModel: string,
  userLocale: string = "en",
): Promise<Recipe> {
  let responseText: string;
  try {
    responseText = (await runWithModel(
      { apiKey, providerId, baseUrl: userBaseUrl, model: userModel },
      { prompt: buildTextPrompt(userLocale, textPrompt), imageBase64: null },
    )).text;
  } catch (err) {
    console.error("network", "Failed to call LLM API for text generation", err);
    throw err;
  }
  return parseRecipeFromLlmResponse(responseText);
}

export type LlmRequestSettings = {
  apiKey: string;
  providerId: LlmProviderId;
  baseUrl: string;
  /** Empty means "Automatic": the recommended model of the provider. */
  model: string;
};

export async function requestLlmContent(
  prompt: string,
  settings: LlmRequestSettings,
  imageBase64: string | null = null,
  signal?: AbortSignal,
): Promise<string> {
  return (await runChecked(settings, { prompt, imageBase64, signal })).text;
}

export class LlmConfigurationError extends Error {
  constructor() {
    super("Invalid assistant configuration");
    this.name = "LlmConfigurationError";
  }
}
export class LlmTimeoutError extends Error {
  constructor() {
    super("Assistant request timed out");
    this.name = "LlmTimeoutError";
  }
}
export function llmAbortError() {
  return Object.assign(new Error("Assistant request cancelled"), {
    name: "AbortError",
  });
}

async function fetchLlmJson(
  url: string,
  init: RequestInit,
  signal?: AbortSignal,
  timeoutMs = 60000,
): Promise<unknown> {
  if (signal?.aborted) throw llmAbortError();
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  let rejectAbort: () => void = () => {};
  const cancellation = new Promise<never>((_, reject) => {
    rejectAbort = () =>
      reject(signal?.aborted ? llmAbortError() : new LlmTimeoutError());
    controller.signal.addEventListener("abort", rejectAbort, { once: true });
  });
  const timeoutId = setTimeout(abort, timeoutMs);
  try {
    return await Promise.race([
      cancellation,
      (async () => {
        const started = Date.now();
        const response = await fetch(url, {
          ...init,
          redirect: "error",
          signal: controller.signal as RequestInit["signal"],
        });
        console.info("network", `Provider answered ${response.status} after ${Date.now() - started} ms`);
        if (!response.ok)
          throw new LlmApiError(
            response.status,
            await response.text().catch(() => ""),
          );
        const data: unknown = await response.json();
        if (signal?.aborted) throw llmAbortError();
        if (controller.signal.aborted) throw new LlmTimeoutError();
        return data;
      })(),
    ]);
  } catch (error) {
    if (signal?.aborted) throw llmAbortError();
    if (controller.signal.aborted) throw new LlmTimeoutError();
    throw error;
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", abort);
    controller.signal.removeEventListener("abort", rejectAbort);
  }
}

/**
 * Only the model and the message are sent: sampling and length settings are
 * left to the provider, because newer models reject the older ones
 * (`temperature`, `max_tokens`) and the defaults suit a recipe.
 */
async function callOpenAiCompatibleApi(
  imageBase64: string | null,
  apiKey: string,
  baseUrl: string,
  model: string,
  prompt: string,
  signal?: AbortSignal,
  providerId?: LlmProviderId,
  timeoutMs?: number,
  lightThinking = providerId === "gemini",
): Promise<string> {
  const content = imageBase64
    ? [
        {
          type: "image_url",
          image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
        },
        { type: "text", text: prompt },
      ]
    : prompt;
  let data: OpenAiResponse;
  try {
  data = (await fetchLlmJson(
    `${baseUrl.replace(/\/$/, "")}/chat/completions`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      // Gemini thinks at length by default: a short think answers in seconds instead of a minute.
      body: JSON.stringify({ model, messages: [{ role: "user", content }], ...(lightThinking ? { reasoning_effort: "low" } : {}) }),
    },
    signal,
    timeoutMs,
  )) as OpenAiResponse;
  } catch (error) {
    // A model that does not think refuses the setting: ask again without it.
    if (lightThinking && error instanceof LlmApiError && error.status === 400 && /reason|thinking/i.test(error.message))
      return callOpenAiCompatibleApi(imageBase64, apiKey, baseUrl, model, prompt, signal, providerId, timeoutMs, false);
    throw error;
  }
  const message = data?.choices?.[0]?.message?.content;
  // Some providers return the answer as a list of parts.
  const result = Array.isArray(message)
    ? message.map((part) => (typeof part?.text === "string" ? part.text : "")).join("")
    : message;
  if (typeof result !== "string" || !result.trim())
    throw new LlmEmptyResponseError();
  return result;
}

/** The provider answered, but with no text (a thinking-only or filtered answer). */
export class LlmEmptyResponseError extends Error {
  constructor() {
    super("Empty response from LLM");
    this.name = "LlmEmptyResponseError";
  }
}

const ANTHROPIC_MAX_TOKENS = 16000;

/**
 * Claude needs `max_tokens`, and its thinking counts toward it. A model with a
 * smaller output limit says so in a 400; the request is then sent again within it.
 */
async function callAnthropicApi(
  imageBase64: string | null,
  apiKey: string,
  baseUrl: string,
  model: string,
  prompt: string,
  signal?: AbortSignal,
  maxTokens = ANTHROPIC_MAX_TOKENS,
): Promise<string> {
  const content = imageBase64
    ? [
        {
          type: "image",
          source: {
            type: "base64",
            media_type: "image/jpeg",
            data: imageBase64,
          },
        },
        { type: "text", text: prompt },
      ]
    : prompt;
  let data: AnthropicResponse;
  try {
    data = (await fetchLlmJson(
      `${baseUrl.replace(/\/$/, "")}/v1/messages`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          messages: [{ role: "user", content }],
        }),
      },
      signal,
    )) as AnthropicResponse;
  } catch (error) {
    const lower = error instanceof LlmApiError && error.status === 400 && /max_tokens/i.test(error.message)
      ? lowerTokenLimit(error.message, maxTokens)
      : null;
    if (lower) return callAnthropicApi(imageBase64, apiKey, baseUrl, model, prompt, signal, lower);
    throw error;
  }
  const result = data?.content
    ?.filter((block) => block.type === "text")
    .map((block) => block.text ?? "")
    .join("\n");
  if (typeof result !== "string" || !result.trim())
    throw new LlmEmptyResponseError();
  return result;
}

/** "max_tokens: 16000 > 8192, which is the maximum…" → 8192. */
export function lowerTokenLimit(message: string, current: number): number | null {
  const limits = (message.match(/\d{3,6}/g) ?? []).map(Number).filter((value) => value >= 256 && value < current);
  if (limits.length) return Math.max(...limits);
  return current > 4096 ? 4096 : null;
}

function parseRecipeFromLlmResponse(responseText: string): Recipe {
  let cleaned = responseText.trim();

  const markdownMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (markdownMatch && markdownMatch[1]) {
    cleaned = markdownMatch[1].trim();
  } else {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace >= firstBrace) {
      cleaned = cleaned.substring(firstBrace, lastBrace + 1);
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned) as unknown;
  } catch (err) {
    console.error("app", "LLM did not return valid JSON", {
      err,
      responseText,
      cleaned,
    });
    throw new Error("LLM did not return valid JSON");
  }

  if (typeof parsed !== "object" || parsed === null) {
    console.error("app", "LLM response is not a JSON object", { parsed });
    throw new Error("LLM response is not a JSON object");
  }

  if ("error" in parsed && parsed.error === "NOT_FOOD") {
    throw new LlmNotFoodError();
  }

  try {
    return jsonLdToRecipe(parsed as Record<string, unknown>);
  } catch (err) {
    console.error("app", "Failed to convert JSON-LD to Recipe", {
      err,
      parsed,
    });
    throw err;
  }
}

export class LlmApiError extends Error {
  readonly status: number;
  constructor(status: number, body: string) {
    super(`LLM API error ${status}: ${body.slice(0, 200)}`);
    this.name = "LlmApiError";
    this.status = status;
  }
}

export class LlmModelNotFoundError extends LlmApiError {
  readonly model: string;
  readonly modelDocsUrl: string;
  constructor(
    status: number,
    originalMessage: string,
    model: string,
    modelDocsUrl: string,
  ) {
    super(status, originalMessage);
    this.name = "LlmModelNotFoundError";
    this.model = model;
    this.modelDocsUrl = modelDocsUrl;
  }
}

export class LlmNotFoodError extends Error {
  constructor() {
    super("The provided content is not related to food or beverages.");
    this.name = "LlmNotFoodError";
  }
}

export function isLlmBillingError(err: LlmApiError): boolean {
  return (
    err.status === 402 ||
    err.status === 403 ||
    // Anthropic reports an empty credit balance as a 400.
    (err.status === 400 && /credit balance/i.test(err.message))
  );
}

/** The provider no longer offers this model, or this account cannot use it. */
export function isModelNotFoundError(err: LlmApiError): boolean {
  if (err.status === 404 || err.status === 410) return true;
  if (err.status !== 400 && err.status !== 403) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes("model not found") ||
    msg.includes("model_not_found") ||
    msg.includes("invalid model") ||
    msg.includes("does not exist") ||
    msg.includes("unknown model") ||
    msg.includes("no such model") ||
    msg.includes("decommissioned") ||
    msg.includes("has been deprecated") ||
    msg.includes("is deprecated") ||
    msg.includes("retired") ||
    msg.includes("no longer available") ||
    msg.includes("no longer supported") ||
    /do not have access to (the )?model|not allowed to (use|access) (the )?model|must be verified to use the model/.test(msg)
  );
}

type OpenAiResponse = {
  choices?: { message?: { content?: string | { text?: string }[] } }[];
};

type AnthropicResponse = {
  content?: { type: string; text?: string }[];
};

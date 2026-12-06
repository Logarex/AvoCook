import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearRecommendedModelCache,
  describeLlmFailure,
  isRetryableLlmError,
  LlmApiError,
  LlmConfigurationError,
  LlmEmptyResponseError,
  LlmTimeoutError,
  providerMessage,
  requestLlmContent,
  testLlmConnection,
  type LlmRequestSettings,
} from "../features/import/photoRecipeImport";
import { rankModels } from "../features/import/llmModels";

const fetcher = vi.fn();
const json = (status: number, body: unknown) => ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) });
const chat = (text: unknown) => json(200, { choices: [{ message: { content: text } }] });
const ids = (...names: string[]) => names.map((id) => ({ id }));
const sent = () => fetcher.mock.calls.filter(([url]) => !String(url).endsWith("/models")).map(([, init]) => JSON.parse(String(init.body)).model);
const settings = (providerId: LlmRequestSettings["providerId"], model = ""): LlmRequestSettings => ({ apiKey: " key\n", providerId, baseUrl: "", model });

beforeEach(() => {
  clearRecommendedModelCache();
  vi.stubGlobal("fetch", fetcher);
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  fetcher.mockReset();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("free providers", () => {
  it.each([
    ["gemini", "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", ids("models/gemini-flash-latest", "models/gemini-3-pro", "models/text-embedding-004"), "gemini-flash-latest"],
    ["mistral", "https://api.mistral.ai/v1/chat/completions", ids("mistral-small-latest", "mistral-large-latest", "mistral-embed"), "mistral-small-latest"],
    ["groq", "https://api.groq.com/openai/v1/chat/completions", ids("llama-4-scout-17b-16e-instruct", "whisper-large-v3"), "llama-4-scout-17b-16e-instruct"],
  ] as const)("answers with %s on the automatic model, with a trimmed key", async (provider, endpoint, models, expected) => {
    fetcher.mockImplementation(async (url: string) => (url.endsWith("/models") ? json(200, { data: models }) : chat("OK")));
    await expect(requestLlmContent("hello", settings(provider))).resolves.toBe("OK");
    const call = fetcher.mock.calls.find(([url]) => !String(url).endsWith("/models"))!;
    expect(call[0]).toBe(endpoint);
    expect(call[1].headers.Authorization).toBe("Bearer key");
    expect(sent()).toEqual([expected]);
  });

  it("reads answers given as a list of parts", async () => {
    fetcher.mockResolvedValue(chat([{ type: "text", text: "O" }, { type: "text", text: "K" }]));
    await expect(requestLlmContent("hello", settings("mistral", "mistral-small-latest"))).resolves.toBe("OK");
  });
});

describe("remembering what works", () => {
  it("starts with the fallback model that answered last time", async () => {
    fetcher.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url.endsWith("/models")) return json(200, { data: ids("models/gemini-flash-latest", "models/gemini-3-flash-lite") });
      return JSON.parse(String(init?.body)).model === "gemini-flash-latest" ? json(503, { error: { message: "busy" } }) : chat("OK");
    });
    await requestLlmContent("one", settings("gemini"));
    fetcher.mockClear();
    await requestLlmContent("two", settings("gemini"));
    expect(sent()).toEqual(["gemini-3-flash-lite"]);
  });
});

describe("Gemini", () => {
  it("asks for a short think, and asks again without it when a model refuses", async () => {
    fetcher.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url.endsWith("/models")) return json(200, { data: ids("models/gemini-flash-latest") });
      const body = JSON.parse(String(init?.body));
      return body.reasoning_effort ? json(400, [{ error: { message: "reasoning_effort is not supported" } }]) : chat("OK");
    });
    await expect(requestLlmContent("hello", settings("gemini"))).resolves.toBe("OK");
    const bodies = fetcher.mock.calls.filter(([url]) => !String(url).endsWith("/models")).map(([, init]) => JSON.parse(String(init.body)));
    expect(bodies.map((body) => body.reasoning_effort)).toEqual(["low", undefined]);
  });

  it("never sends the thinking setting to other providers", async () => {
    fetcher.mockResolvedValue(chat("OK"));
    await requestLlmContent("hello", settings("mistral", "mistral-small-latest"));
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).not.toHaveProperty("reasoning_effort");
  });
});

describe("fallback to another model", () => {
  it("tries the next model when the first is out of quota", async () => {
    fetcher.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url.endsWith("/models")) return json(200, { data: ids("models/gemini-flash-latest", "models/gemini-3-flash-lite") });
      return JSON.parse(String(init?.body)).model === "gemini-flash-latest"
        ? json(429, { error: { message: "Quota exceeded for model gemini-flash-latest" } })
        : chat("OK");
    });
    const result = await testLlmConnection(settings("gemini"));
    expect(result.model).toBe("gemini-3-flash-lite");
    expect(sent()).toEqual(["gemini-flash-latest", "gemini-3-flash-lite"]);
  });

  it("tries another model after an empty answer or an overloaded server", async () => {
    let calls = 0;
    fetcher.mockImplementation(async (url: string) => {
      if (url.endsWith("/models")) return json(200, { data: ids("mistral-small-latest", "mistral-medium-latest", "mistral-large-latest") });
      calls += 1;
      return calls === 1 ? chat("") : calls === 2 ? json(503, { message: "Service unavailable" }) : chat("OK");
    });
    await expect(requestLlmContent("hello", settings("mistral"))).resolves.toBe("OK");
    expect(sent()).toHaveLength(3);
  });

  it("stops at once on a refused key, even while reading the model list", async () => {
    fetcher.mockResolvedValue(json(401, { error: { message: "API key not valid" } }));
    await expect(requestLlmContent("hello", settings("gemini"))).rejects.toMatchObject({ status: 401 });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("never tries more than three models", async () => {
    fetcher.mockImplementation(async (url: string) =>
      url.endsWith("/models") ? json(200, { data: ids("a-small", "b-small", "c-small", "d-small") }) : json(429, { error: { message: "busy" } }),
    );
    await expect(requestLlmContent("hello", settings("custom", ""))).rejects.toBeInstanceOf(LlmConfigurationError);
    await expect(requestLlmContent("hello", { ...settings("groq"), model: "" })).rejects.toMatchObject({ status: 429 });
    expect(sent().length).toBeLessThanOrEqual(3);
  });
});

describe("explaining failures", () => {
  it("extracts the provider's own message from the usual error bodies", () => {
    expect(providerMessage(new LlmApiError(429, JSON.stringify({ error: { message: "Quota exceeded" } })))).toBe("Quota exceeded");
    expect(providerMessage(new LlmApiError(401, JSON.stringify({ message: "Unauthorized" })))).toBe("Unauthorized");
    expect(providerMessage(new LlmApiError(500, "plain text"))).toBe("plain text");
    expect(providerMessage(new LlmApiError(503, JSON.stringify([{ error: { message: "The model is overloaded." } }])))).toBe("The model is overloaded.");
    expect(providerMessage(new Error("x"))).toBe("");
    expect(describeLlmFailure(new LlmApiError(429, JSON.stringify({ error: { message: "Quota" } })))).toBe("429 Quota");
  });

  it("retries only what another model can fix", () => {
    expect(isRetryableLlmError(new LlmApiError(429, ""))).toBe(true);
    expect(isRetryableLlmError(new LlmApiError(503, ""))).toBe(true);
    expect(isRetryableLlmError(new LlmApiError(404, ""))).toBe(true);
    expect(isRetryableLlmError(new LlmEmptyResponseError())).toBe(true);
    expect(isRetryableLlmError(new LlmApiError(401, ""))).toBe(false);
    expect(isRetryableLlmError(new LlmApiError(400, "bad request"))).toBe(false);
    expect(isRetryableLlmError(new LlmTimeoutError())).toBe(false);
  });

  it("ranks alternatives without repeating a model", () => {
    expect(rankModels("gemini", ids("models/gemini-flash-latest", "models/gemini-3-flash-lite", "models/gemini-3-pro"))).toEqual([
      "gemini-flash-latest",
      "gemini-3-flash-lite",
      "gemini-3-pro",
    ]);
    expect(rankModels("gemini", ids("models/gemini-3-flash-lite"))).toEqual(["gemini-3-flash-lite"]);
    expect(rankModels("groq", [])).toEqual([]);
  });

  it("tries a lite Gemini model right after the first one, as busy Flash models stall together", () => {
    const models = ids("models/gemini-flash-latest", "models/gemini-3.8-flash", "models/gemini-3.7-flash", "models/gemini-3.8-flash-lite");
    expect(rankModels("gemini", models)).toEqual(["gemini-flash-latest", "gemini-3.8-flash-lite", "gemini-3.8-flash"]);
    expect(rankModels("gemini", ids("models/gemini-flash-latest", "models/gemini-3.8-flash"))).toEqual(["gemini-flash-latest", "gemini-3.8-flash"]);
  });
});

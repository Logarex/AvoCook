import { afterEach, expect, it, vi } from "vitest";
import { buildTextPrompt, generateRecipeFromText } from "../features/import/photoRecipeImport";
const polish = "Pierogi z serem\nSkładniki: 250 g mąki, 100 g twarogu, woda.\nPrzygotowanie: Zagnieć ciasto, dodaj nadzienie i ugotuj pierogi.";
afterEach(() => vi.unstubAllGlobals());
it.each(["en", "fr", "pl-PL"])("keeps pasted Polish recipes independent of app language %s", async (locale) => {
  const result = { name: "Pierogi z serem", recipeIngredient: ["250 g mąki", "100 g twarogu"], recipeInstructions: ["Zagnieć ciasto.", "Ugotuj pierogi."] };
  const fetcher = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(result) } }] }) }));
  vi.stubGlobal("fetch", fetcher);
  const recipe = await generateRecipeFromText(polish, "test-key", "openai", "", "gpt-test", locale);
  const body = JSON.parse((fetcher.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
  const prompt = body.messages[0].content as string;
  expect(prompt).toContain(polish);
  expect(prompt).toContain("PRESERVE its original language, including Polish");
  expect(prompt).not.toContain("MUST be written in");
  expect(recipe.name).toBe(result.name);
  expect(recipe.recipeIngredient).toEqual(result.recipeIngredient);
});
it("permits an explicit translation and forbids invented nutrition", () => {
  const prompt = buildTextPrompt("en", polish + "\nTranslate this recipe into French.");
  expect(prompt).toContain("Translate only when the user explicitly asks");
  expect(prompt).toContain("never invent or estimate them");
});

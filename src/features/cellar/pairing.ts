import { appellationById, findAppellation, foldAppellation, tasteProfile, type TasteProfile } from "./appellations";
import { wineStage } from "./cellar";
import type { Wine, WineColor, WineStage } from "./types";

/**
 * Food and wine pairing that runs offline. Rules come from classic sommelier
 * principles (acidity cuts fat, tannin needs protein, sweetness tames spice,
 * the wine must be as sweet as the dessert). Every suggestion carries the
 * reasons it was chosen, so the person can judge it.
 */
export const DISH_KINDS = ["fish", "shellfish", "poultry", "pork", "redMeat", "game", "cheese", "blueCheese", "vegetables", "mushroom", "egg", "pasta", "dessert"] as const;
export type DishKind = (typeof DISH_KINDS)[number];

export type DishFeatures = {
  kinds: DishKind[];
  rich: boolean;
  spicy: boolean;
  acidic: boolean;
  smoky: boolean;
};

// Folded word stems in the six app languages; a stem matches at the start of a word.
const WORDS: Record<DishKind | "rich" | "spicy" | "acidic" | "smoky", string[]> = {
  fish: ["saumon", "salmon", "cabillaud", "cod", "thon", "tuna", "truite", "trout", "dorade", "sole", "colin", "merlu", "poisson", "fish", "lachs", "fisch", "pescado", "pesce", "fisk", "sardine", "maquereau", "mackerel", "haddock", "lieu noir", "eglefin", "anchois", "merluza", "bacalao", "baccala", "bar ", "loup de mer", "flétan", "fletan", "halibut", "laks", "torsk", "tonno", "salmone", "merluzzo"],
  shellfish: ["crevette", "shrimp", "prawn", "gambas", "moule", "mussel", "huitre", "oyster", "saint jacques", "scallop", "crabe", "crab", "homard", "lobster", "langoustine", "calamar", "squid", "seiche", "poulpe", "octopus", "garnele", "cozze", "vongole", "rejer", "muschel", "fruits de mer", "seafood", "mariscos", "frutti di mare"],
  poultry: ["poulet", "chicken", "dinde", "turkey", "canard", "duck", "pintade", "volaille", "chapon", "hahnchen", "huhn", "pollo", "kylling", "pato", "anatra", "ente", "veau", "veal", "kalb", "ternera lechal", "vitello", "kalv", "lapin", "rabbit", "kaninchen", "conejo", "coniglio"],
  pork: ["porc", "pork", "jambon", "ham", "lardon", "bacon", "saucisse", "sausage", "chorizo", "schwein", "cerdo", "maiale", "svin", "rillette", "pancetta", "speck", "wurst", "salsiccia", "flaesk", "boudin"],
  redMeat: ["boeuf", "beef", "steak", "entrecote", "agneau", "lamb", "bourguignon", "rind", "ternera", "manzo", "okse", "mouton", "gigot", "lamm", "cordero", "agnello", "lam ", "hachis", "burger", "bolognaise", "bolognese", "chili con carne", "daube", "pot au feu"],
  game: ["chevreuil", "venison", "sanglier", "boar", "lievre", "hare", "pigeon", "faisan", "pheasant", "caille", "quail", "gibier", "wild", "reh", "hirsch", "ciervo", "jabali", "cervo", "cinghiale", "vildt", "hjort", "magret"],
  cheese: ["fromage", "cheese", "comte", "raclette", "fondue", "gruyere", "camembert", "brie", "chevre", "parmesan", "mozzarella", "kase", "queso", "formaggio", "ost ", "tartiflette", "reblochon", "munster", "emmental", "cheddar", "feta", "beaufort"],
  blueCheese: ["roquefort", "bleu", "gorgonzola", "stilton", "fourme", "blauschimmel", "blue cheese"],
  vegetables: ["legume", "vegetable", "courgette", "zucchini", "aubergine", "poivron", "ratatouille", "salade", "salad", "epinard", "spinach", "potiron", "potimarron", "butternut", "gemuse", "verdura", "verdure", "gront", "lentille", "lentil", "pois chiche", "chickpea", "tofu", "veloute", "soupe", "soup"],
  mushroom: ["champignon", "cepe", "girolle", "morille", "mushroom", "truffe", "truffle", "pilz", "seta", "funghi", "svampe", "porcini"],
  egg: ["oeuf", "egg", "omelette", "quiche", "huevo", "uovo", "frittata", "tortilla"],
  pasta: ["pates", "pasta", "spaghetti", "lasagne", "lasagna", "pizza", "tagliatelle", "penne", "nudeln", "pastasciutta"],
  dessert: ["chocolat", "chocolate", "gateau", "cake", "dessert", "tiramisu", "creme brulee", "mousse au", "sorbet", "glace", "ice cream", "biscuit", "cookie", "crumble", "kuchen", "postre", "dolce", "kage", "macaron", "brownie", "clafoutis", "tarte aux", "tarte tatin", "fondant", "panna cotta", "flan", "pudding", "torte", "schokolade"],
  rich: ["creme", "cream", "beurre", "butter", "gratin", "sahne", "nata", "panna", "flode", "hollandaise", "carbonara", "mayonnaise", "foie gras", "confit"],
  spicy: ["piment", "chili", "curry", "harissa", "epice", "spicy", "gingembre", "ginger", "wasabi", "sriracha", "scharf", "picante", "piccante", "staerk", "tandoori", "massala", "masala", "thai"],
  acidic: ["tomate", "tomato", "citron", "lemon", "vinaigre", "vinegar", "vinaigrette", "tomaten", "limon", "pomodoro", "limone", "lime", "ceviche"],
  smoky: ["fume", "smoked", "barbecue", "bbq", "grille", "grilled", "plancha", "geraeuchert", "ahumado", "affumicato", "roget"],
};

const matchers = Object.fromEntries(
  Object.entries(WORDS).map(([key, words]) => [
    key,
    // A trailing space in the list means "whole word" ("bar " is not "barbecue").
    words.map((word) => ` ${foldAppellation(word)}${word.endsWith(" ") ? " " : ""}`),
  ]),
) as Record<keyof typeof WORDS, string[]>;

/** Reads what a dish is made of from its title, category and ingredients. */
export function dishFeatures(parts: (string | undefined)[]): DishFeatures {
  const folded = ` ${foldAppellation(parts.filter(Boolean).join(" \n "))} `;
  const has = (key: keyof typeof WORDS) => matchers[key].some((word) => folded.includes(word));
  const kinds = DISH_KINDS.filter((kind) => has(kind));
  return { kinds, rich: has("rich") || kinds.includes("cheese"), spicy: has("spicy"), acidic: has("acidic"), smoky: has("smoky") };
}

export type PairingReason =
  | "acidityCutsFat"
  | "tanninMeetsMeat"
  | "lightRedFish"
  | "freshWithSeafood"
  | "sweetTamesSpice"
  | "sweetWithDessert"
  | "sweetWithBlue"
  | "bubblesEverywhere"
  | "freshForAcid"
  | "earthyMushroom"
  | "peakNow"
  | "drinkSoon"
  | "tooYoung";

/** Most telling reason first: the dish, then the bottle's moment. */
const REASON_ORDER: PairingReason[] = [
  "freshWithSeafood", "tanninMeetsMeat", "lightRedFish", "sweetWithDessert", "sweetWithBlue", "acidityCutsFat",
  "sweetTamesSpice", "earthyMushroom", "freshForAcid", "bubblesEverywhere", "drinkSoon", "peakNow", "tooYoung",
];

export type PairingLevel = "ideal" | "good" | "possible";

export type WinePairing = {
  wine: Wine;
  score: number;
  level: PairingLevel;
  stage: WineStage;
  reasons: PairingReason[];
};

const BASE: Record<DishKind | "any", Partial<Record<WineColor, number>>> = {
  fish: { white: 55, sparkling: 50, rose: 42, red: 18, sweet: 10, fortified: 0 },
  shellfish: { white: 58, sparkling: 56, rose: 36, red: 5, sweet: 10, fortified: 0 },
  poultry: { white: 50, red: 46, rose: 42, sparkling: 36, sweet: 15, fortified: 5 },
  pork: { white: 45, red: 46, rose: 46, sparkling: 32, sweet: 15, fortified: 5 },
  redMeat: { red: 60, rose: 26, white: 12, sparkling: 10, sweet: 0, fortified: 10 },
  game: { red: 60, rose: 15, white: 10, sparkling: 5, sweet: 5, fortified: 20 },
  cheese: { white: 46, red: 40, sweet: 40, sparkling: 36, fortified: 40, rose: 30 },
  blueCheese: { sweet: 60, fortified: 55, red: 25, white: 25, sparkling: 15, rose: 10 },
  vegetables: { white: 46, rose: 46, red: 34, sparkling: 40, sweet: 10, fortified: 5 },
  mushroom: { red: 52, white: 42, rose: 30, sparkling: 25, sweet: 5, fortified: 10 },
  egg: { white: 42, sparkling: 46, rose: 36, red: 25, sweet: 10, fortified: 5 },
  pasta: { red: 46, rose: 42, white: 38, sparkling: 30, sweet: 5, fortified: 5 },
  dessert: { sweet: 60, fortified: 55, sparkling: 35, red: 0, white: 0, rose: 5 },
  any: { white: 38, red: 38, rose: 38, sparkling: 40, sweet: 10, fortified: 10 },
};

function profileOf(wine: Wine): TasteProfile {
  const appellation = appellationById(wine.appellationId) ?? findAppellation([wine.appellation, wine.name].filter(Boolean).join(" "));
  return tasteProfile(wine.color, appellation);
}

/** Scores one wine for one dish, 0 to 100, with the reasons behind it. */
export function scoreWine(wine: Wine, dish: DishFeatures, currentYear = new Date().getFullYear()): WinePairing {
  const profile = profileOf(wine);
  const kinds = dish.kinds.length ? dish.kinds : (["any"] as const);
  let score = Math.max(...kinds.map((kind) => BASE[kind][wine.color] ?? 0));
  const reasons = new Set<PairingReason>();
  const has = (kind: DishKind) => dish.kinds.includes(kind);
  const isDessert = has("dessert");

  if (dish.rich && profile.acidity >= 3) { score += 10; reasons.add("acidityCutsFat"); }
  if (dish.rich && profile.acidity <= 1 && !isDessert) score -= 6;
  if (dish.acidic && profile.acidity >= 2 && !isDessert) { score += 5; reasons.add("freshForAcid"); }
  if (dish.acidic && profile.acidity <= 1) score -= 10;
  if (dish.spicy) {
    if (profile.tannin >= 2) score -= 15;
    if (profile.sweetness >= 1 && !isDessert) { score += 12; reasons.add("sweetTamesSpice"); }
    if (wine.color === "white" || wine.color === "rose") score += 4;
  }
  if ((has("fish") || has("shellfish")) && wine.color === "red") {
    if (profile.tannin <= 1) { score += 16; reasons.add("lightRedFish"); } else score -= 12;
  }
  if ((has("fish") || has("shellfish")) && (wine.color === "white" || wine.color === "sparkling") && profile.acidity >= 2) reasons.add("freshWithSeafood");
  if ((has("redMeat") || has("game")) && wine.color === "red") {
    if (profile.tannin >= 2) { score += 10; reasons.add("tanninMeetsMeat"); }
    if (profile.body >= 3) score += 5;
    if (dish.smoky && profile.body >= 2) score += 3;
  }
  if (has("mushroom") && wine.color === "red" && profile.tannin <= 2) { score += 6; reasons.add("earthyMushroom"); }
  if (isDessert) {
    if (profile.sweetness >= 2) { score += 8; reasons.add("sweetWithDessert"); } else score = Math.min(score, 12);
  }
  if (has("blueCheese") && profile.sweetness >= 2) reasons.add("sweetWithBlue");
  if (wine.color === "sparkling" && !isDessert && !dish.kinds.some((kind) => kind === "redMeat" || kind === "game")) reasons.add("bubblesEverywhere");

  const stage = wineStage(wine, currentYear);
  if (stage === "peak") { score += 8; reasons.add("peakNow"); }
  if (stage === "drinkSoon" || stage === "past") { score += 10; reasons.add("drinkSoon"); }
  if (stage === "wait") { score -= 25; reasons.add("tooYoung"); }

  const final = Math.max(0, Math.min(100, Math.round(score + 20)));
  const level: PairingLevel = final >= 75 ? "ideal" : final >= 58 ? "good" : "possible";
  return { wine, score: final, level, stage, reasons: REASON_ORDER.filter((reason) => reasons.has(reason)) };
}

/** The best bottles of the cellar for a dish, most suitable first. */
export function pairWines(wines: Wine[], dish: DishFeatures, limit = 3, currentYear = new Date().getFullYear()): WinePairing[] {
  return wines
    .filter((wine) => wine.quantity > 0)
    .map((wine) => scoreWine(wine, dish, currentYear))
    .filter((pairing) => pairing.score >= 45)
    .sort((a, b) => b.score - a.score || (a.wine.vintage ?? 9999) - (b.wine.vintage ?? 9999))
    .slice(0, limit);
}

/** Recipes from the person's book that suit a wine, best first. */
export function recipesForWine<T extends { id: string | null; name: string; recipeCategory?: string; recipeIngredient?: string[]; keywords?: string }>(
  wine: Wine,
  recipes: T[],
  limit = 4,
): T[] {
  return recipes
    .map((recipe) => ({
      recipe,
      score: scoreWine({ ...wine, window: undefined }, dishFeatures([recipe.name, recipe.recipeCategory, recipe.keywords, ...(recipe.recipeIngredient ?? [])])).score,
    }))
    .filter(({ score }) => score >= 70)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ recipe }) => recipe);
}

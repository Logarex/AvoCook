/**
 * A drawn dish for recipes without a photo, picked from the recipe's own words
 * (name first, then category and keywords) in the six app languages.
 */
export type RecipeArt =
  | "fish"
  | "soup"
  | "salad"
  | "gratin"
  | "dessert"
  | "pancakes"
  | "pasta"
  | "bread"
  | "rice"
  | "meat"
  | "plate";

const RULES: [RecipeArt, RegExp][] = [
  ["pancakes", /pancake|crepe|gaufre|waffle|pfannkuchen|tortit|frittell|pandekage|blini/],
  ["soup", /soup|veloute|potage|bouillon|minestr|gaspacho|gazpacho|suppe|sopa|zuppa|vellutat|crema de|ramen|pho\b/],
  ["salad", /salad|salat|ensalad|insalat|taboul|coleslaw|poke/],
  ["pasta", /pasta|pates|spaghet|tagliatel|penne|fusill|lasagn|nouille|noodle|nudel|macaron[ie]|gnocchi|ravioli|linguin|carbonara|bolognese/],
  ["rice", /risotto|riz\b|rice|reis|arroz|\briso\b|paella|curry|biryani|pilaf|sushi|dal\b|dahl/],
  ["fish", /saumon|salmon|lachs|salmone|laks|poisson|fish|fisch|pescado|pesce|cabillaud|\bcod\b|thon|tuna|crevette|shrimp|prawn|gamba|moule|mussel|bar\b|dorade|truite|trout|sardine|maquereau/],
  ["gratin", /ratatouille|tian\b|legumes? (rotis|au four)|chou-?fleur|cauliflower|aubergine|eggplant|gratin|tarte|quiche|pizza|tart\b|flan\b|clafoutis|crumble|parmentier|moussaka|focaccia|galette|tortilla/],
  ["bread", /banana bread|pain|bread|brot|brioche|baguette|\bpan\b|pane\b|brod|loaf|scone|muffin|bagel/],
  ["dessert", /dessert|gateau|cake|kuchen|tarta|torta|kage|fondant|chocolat|chocolate|schoko|brownie|cookie|biscuit|mousse|tiramisu|creme brulee|panna cotta|cheesecake|glace|ice cream|sorbet|madeleine|financier|macaron\b|sucre/],
  ["meat", /poulet|chicken|huhn|pollo|kylling|boeuf|beef|rind|carne|manzo|steak|porc|pork|schwein|cerdo|maiale|agneau|lamb|lamm|cordero|agnello|veau|veal|canard|duck|dinde|turkey|saucisse|sausage|burger|boulette|meatball|roti|roast|chili/],
];

const fold = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/œ/g, "oe")
    .toLowerCase();

export function recipeArt(recipe: { name?: string | null; recipeCategory?: string | null; keywords?: string | null }): RecipeArt {
  for (const text of [recipe.name, recipe.recipeCategory, recipe.keywords]) {
    if (!text) continue;
    const folded = fold(text);
    const rule = RULES.find(([, pattern]) => pattern.test(folded));
    if (rule) return rule[0];
  }
  return "plate";
}

/** Soft background behind each dish, so a list of recipes reads like a menu. */
export const RECIPE_ART_BACKGROUND: Record<RecipeArt, string> = {
  fish: "#F3D9C7",
  soup: "#EECB9D",
  salad: "#DCE7DA",
  gratin: "#E7DCC9",
  dessert: "#E9D3D0",
  pancakes: "#F2E2C2",
  pasta: "#F4E0C6",
  bread: "#EAD8BF",
  rice: "#ECE5D0",
  meat: "#EED4CA",
  plate: "#DDE6E1",
};

import type { WineColor } from "./types";

/**
 * Built-in appellation catalogue: works offline, never sends anything.
 *
 * Names, regions and colours follow the official French (INAO) and European
 * (eAmbrosia) registers. Cellaring windows and taste profiles are indicative
 * averages for a good vintage, written for AvoCook: the person can always
 * correct them for each bottle. Contributions welcome, see docs/CELLAR.md.
 *
 * A window is four offsets in years after the vintage:
 * [open from, peak from, peak until, drink by].
 */
export type WindowOffsets = readonly [number, number, number, number];
export type TasteProfile = {
  /** 1 light → 3 full. */
  body: number;
  /** 1 soft → 3 lively. */
  acidity: number;
  /** 0 none → 3 firm. */
  tannin: number;
  /** 0 dry → 3 sweet. */
  sweetness: number;
};
export type Appellation = {
  id: string;
  name: string;
  aliases: string[];
  region: string;
  country: string;
  colors: Partial<Record<WineColor, WindowOffsets>>;
  grapes: Partial<Record<WineColor, string[]>>;
  profile: Partial<TasteProfile>;
};

export const DEFAULT_WINDOWS: Record<WineColor, WindowOffsets> = {
  red: [2, 4, 8, 12],
  white: [1, 2, 4, 7],
  rose: [0, 0, 1, 2],
  sparkling: [0, 1, 3, 6],
  sweet: [3, 6, 15, 30],
  fortified: [0, 2, 15, 30],
};

export const DEFAULT_PROFILES: Record<WineColor, TasteProfile> = {
  red: { body: 2, acidity: 2, tannin: 2, sweetness: 0 },
  white: { body: 2, acidity: 2, tannin: 0, sweetness: 0 },
  rose: { body: 1, acidity: 2, tannin: 0, sweetness: 0 },
  sparkling: { body: 1, acidity: 3, tannin: 0, sweetness: 0 },
  sweet: { body: 3, acidity: 2, tannin: 0, sweetness: 3 },
  fortified: { body: 3, acidity: 1, tannin: 1, sweetness: 2 },
};

type Colors = Partial<Record<WineColor, WindowOffsets | true>>;
type Grapes = string[] | Partial<Record<WineColor, string[]>>;

function entry(
  name: string,
  region: string,
  country: string,
  colors: Colors,
  grapes: Grapes = [],
  profile: Partial<TasteProfile> = {},
  aliases: string[] = [],
): Appellation {
  const resolved = Object.fromEntries(
    Object.entries(colors).map(([color, window]) => [color, window === true ? DEFAULT_WINDOWS[color as WineColor] : window]),
  ) as Appellation["colors"];
  const byColor = Array.isArray(grapes)
    ? Object.fromEntries(Object.keys(resolved).map((color) => [color, grapes]))
    : grapes;
  return {
    id: foldAppellation(name).replace(/ /g, "-"),
    name,
    aliases,
    region,
    country,
    colors: resolved,
    grapes: byColor,
    profile,
  };
}

const PN = ["Pinot noir"], CH = ["Chardonnay"], GA = ["Gamay"], SB = ["Sauvignon blanc"];
const BX_RED = ["Cabernet sauvignon", "Merlot", "Cabernet franc"], BX_RIGHT = ["Merlot", "Cabernet franc"];
const BX_WHITE = ["Sauvignon blanc", "Sémillon"], SWEET_BX = ["Sémillon", "Sauvignon blanc", "Muscadelle"];
const GSM = ["Grenache", "Syrah", "Mourvèdre"], SY = ["Syrah"], CF = ["Cabernet franc"], CHENIN = ["Chenin blanc"];
const CHAMP = ["Chardonnay", "Pinot noir", "Pinot meunier"];
const FIRM = { tannin: 3, body: 3 };

export const APPELLATIONS: Appellation[] = [
  // Bourgogne
  entry("Bourgogne", "Bourgogne", "FR", { red: [1, 2, 5, 8], white: [1, 2, 4, 6] }, { red: PN, white: CH }, { tannin: 1 }),
  entry("Bourgogne Aligoté", "Bourgogne", "FR", { white: [0, 1, 2, 4] }, ["Aligoté"], { acidity: 3, body: 1 }),
  entry("Chablis", "Bourgogne", "FR", { white: [1, 2, 5, 8] }, CH, { acidity: 3, body: 1 }),
  entry("Petit Chablis", "Bourgogne", "FR", { white: [0, 1, 2, 4] }, CH, { acidity: 3, body: 1 }),
  entry("Chablis Premier Cru", "Bourgogne", "FR", { white: [2, 4, 9, 14] }, CH, { acidity: 3 }, ["chablis 1er cru"]),
  entry("Chablis Grand Cru", "Bourgogne", "FR", { white: [3, 6, 15, 20] }, CH, { acidity: 3, body: 3 }),
  entry("Mâcon-Villages", "Bourgogne", "FR", { white: [0, 1, 3, 5] }, CH, {}, ["macon villages", "macon"]),
  entry("Pouilly-Fuissé", "Bourgogne", "FR", { white: [1, 3, 7, 10] }, CH, { body: 3 }),
  entry("Saint-Véran", "Bourgogne", "FR", { white: [0, 1, 4, 6] }, CH),
  entry("Meursault", "Bourgogne", "FR", { white: [2, 4, 10, 15] }, CH, { body: 3 }),
  entry("Puligny-Montrachet", "Bourgogne", "FR", { white: [3, 5, 12, 18] }, CH, { body: 3, acidity: 3 }),
  entry("Chassagne-Montrachet", "Bourgogne", "FR", { white: [3, 5, 12, 18], red: [3, 5, 10, 15] }, { white: CH, red: PN }, { body: 3 }),
  entry("Corton-Charlemagne", "Bourgogne", "FR", { white: [4, 7, 15, 25] }, CH, { body: 3 }),
  entry("Corton", "Bourgogne", "FR", { red: [5, 8, 18, 25] }, PN, FIRM),
  entry("Gevrey-Chambertin", "Bourgogne", "FR", { red: [3, 6, 12, 20] }, PN),
  entry("Chambolle-Musigny", "Bourgogne", "FR", { red: [3, 5, 12, 18] }, PN, { tannin: 1 }),
  entry("Vosne-Romanée", "Bourgogne", "FR", { red: [3, 6, 15, 25] }, PN),
  entry("Nuits-Saint-Georges", "Bourgogne", "FR", { red: [3, 5, 12, 18] }, PN),
  entry("Clos de Vougeot", "Bourgogne", "FR", { red: [4, 8, 20, 30] }, PN, FIRM),
  entry("Pommard", "Bourgogne", "FR", { red: [3, 6, 12, 18] }, PN, { tannin: 3 }),
  entry("Volnay", "Bourgogne", "FR", { red: [2, 5, 10, 15] }, PN, { tannin: 1 }),
  entry("Beaune", "Bourgogne", "FR", { red: [2, 4, 10, 14], white: [2, 3, 7, 10] }, { red: PN, white: CH }),
  entry("Aloxe-Corton", "Bourgogne", "FR", { red: [3, 5, 12, 18] }, PN),
  entry("Santenay", "Bourgogne", "FR", { red: [2, 3, 7, 10] }, PN),
  entry("Marsannay", "Bourgogne", "FR", { red: [1, 3, 6, 9], rose: true }, PN),
  entry("Mercurey", "Bourgogne", "FR", { red: [2, 3, 7, 10], white: [1, 2, 5, 8] }, { red: PN, white: CH }),
  entry("Givry", "Bourgogne", "FR", { red: [1, 3, 6, 9] }, PN),
  entry("Rully", "Bourgogne", "FR", { red: [1, 2, 5, 8], white: [1, 2, 5, 8] }, { red: PN, white: CH }),
  entry("Irancy", "Bourgogne", "FR", { red: [2, 3, 6, 10] }, PN),
  entry("Crémant de Bourgogne", "Bourgogne", "FR", { sparkling: [0, 1, 3, 5] }, ["Chardonnay", "Pinot noir"]),
  // Beaujolais
  entry("Beaujolais", "Beaujolais", "FR", { red: [0, 0, 1, 3] }, GA, { body: 1, tannin: 1 }),
  entry("Beaujolais-Villages", "Beaujolais", "FR", { red: [0, 1, 2, 4] }, GA, { body: 1, tannin: 1 }),
  entry("Brouilly", "Beaujolais", "FR", { red: [0, 1, 3, 5] }, GA, { tannin: 1 }),
  entry("Côte de Brouilly", "Beaujolais", "FR", { red: [1, 2, 5, 8] }, GA),
  entry("Chiroubles", "Beaujolais", "FR", { red: [0, 1, 3, 5] }, GA, { body: 1, tannin: 1 }),
  entry("Fleurie", "Beaujolais", "FR", { red: [1, 2, 5, 8] }, GA, { tannin: 1 }),
  entry("Juliénas", "Beaujolais", "FR", { red: [1, 2, 5, 8] }, GA),
  entry("Saint-Amour", "Beaujolais", "FR", { red: [0, 1, 4, 6] }, GA, { tannin: 1 }),
  entry("Morgon", "Beaujolais", "FR", { red: [1, 3, 7, 10] }, GA),
  entry("Moulin-à-Vent", "Beaujolais", "FR", { red: [2, 4, 10, 15] }, GA, { body: 3 }),
  entry("Chénas", "Beaujolais", "FR", { red: [1, 3, 7, 10] }, GA),
  entry("Régnié", "Beaujolais", "FR", { red: [0, 1, 4, 6] }, GA, { tannin: 1 }),
  // Bordeaux
  entry("Bordeaux", "Bordeaux", "FR", { red: [1, 2, 5, 8], white: [0, 1, 2, 4], rose: true }, { red: BX_RED, white: BX_WHITE, rose: BX_RIGHT }),
  entry("Bordeaux Supérieur", "Bordeaux", "FR", { red: [2, 3, 6, 10] }, BX_RED),
  entry("Médoc", "Bordeaux", "FR", { red: [3, 5, 10, 15] }, BX_RED, { tannin: 3 }),
  entry("Haut-Médoc", "Bordeaux", "FR", { red: [3, 6, 12, 18] }, BX_RED, { tannin: 3 }),
  entry("Margaux", "Bordeaux", "FR", { red: [5, 8, 20, 30] }, BX_RED, { tannin: 3 }),
  entry("Pauillac", "Bordeaux", "FR", { red: [6, 10, 25, 35] }, BX_RED, FIRM),
  entry("Saint-Julien", "Bordeaux", "FR", { red: [5, 8, 20, 30] }, BX_RED, FIRM),
  entry("Saint-Estèphe", "Bordeaux", "FR", { red: [6, 10, 22, 30] }, BX_RED, FIRM),
  entry("Listrac-Médoc", "Bordeaux", "FR", { red: [4, 6, 12, 18] }, BX_RED, { tannin: 3 }),
  entry("Moulis-en-Médoc", "Bordeaux", "FR", { red: [4, 6, 12, 18] }, BX_RED, { tannin: 3 }, ["moulis"]),
  entry("Pessac-Léognan", "Bordeaux", "FR", { red: [4, 7, 18, 25], white: [2, 4, 10, 15] }, { red: BX_RED, white: BX_WHITE }, { body: 3 }),
  entry("Graves", "Bordeaux", "FR", { red: [3, 5, 10, 15], white: [1, 2, 6, 10] }, { red: BX_RED, white: BX_WHITE }),
  entry("Saint-Émilion", "Bordeaux", "FR", { red: [3, 5, 12, 18] }, BX_RIGHT),
  entry("Saint-Émilion Grand Cru", "Bordeaux", "FR", { red: [4, 7, 18, 25] }, BX_RIGHT, { body: 3 }),
  entry("Pomerol", "Bordeaux", "FR", { red: [4, 7, 18, 25] }, BX_RIGHT, { body: 3 }),
  entry("Lalande-de-Pomerol", "Bordeaux", "FR", { red: [3, 5, 10, 15] }, BX_RIGHT),
  entry("Fronsac", "Bordeaux", "FR", { red: [3, 5, 12, 18] }, BX_RIGHT),
  entry("Côtes de Bourg", "Bordeaux", "FR", { red: [2, 4, 8, 12] }, BX_RIGHT),
  entry("Blaye Côtes de Bordeaux", "Bordeaux", "FR", { red: [2, 3, 7, 10] }, BX_RIGHT),
  entry("Castillon Côtes de Bordeaux", "Bordeaux", "FR", { red: [2, 4, 8, 12] }, BX_RIGHT),
  entry("Entre-Deux-Mers", "Bordeaux", "FR", { white: [0, 1, 2, 3] }, BX_WHITE, { acidity: 3, body: 1 }),
  entry("Sauternes", "Bordeaux", "FR", { sweet: [5, 10, 30, 50] }, SWEET_BX),
  entry("Barsac", "Bordeaux", "FR", { sweet: [5, 8, 25, 40] }, SWEET_BX),
  entry("Loupiac", "Bordeaux", "FR", { sweet: [2, 4, 10, 15] }, SWEET_BX),
  entry("Cadillac", "Bordeaux", "FR", { sweet: [2, 4, 10, 15] }, SWEET_BX),
  entry("Crémant de Bordeaux", "Bordeaux", "FR", { sparkling: [0, 1, 3, 5] }, BX_WHITE),
  // Vallée du Rhône
  entry("Côtes du Rhône", "Vallée du Rhône", "FR", { red: [1, 2, 4, 6], white: [0, 1, 2, 4], rose: true }, { red: GSM, white: ["Grenache blanc", "Viognier", "Marsanne"], rose: GSM }),
  entry("Côtes du Rhône Villages", "Vallée du Rhône", "FR", { red: [2, 3, 6, 9] }, GSM),
  entry("Crozes-Hermitage", "Vallée du Rhône", "FR", { red: [2, 3, 7, 10], white: [1, 2, 4, 6] }, { red: SY, white: ["Marsanne", "Roussanne"] }),
  entry("Hermitage", "Vallée du Rhône", "FR", { red: [6, 10, 25, 35], white: [4, 8, 20, 30] }, { red: SY, white: ["Marsanne", "Roussanne"] }, FIRM),
  entry("Saint-Joseph", "Vallée du Rhône", "FR", { red: [2, 4, 8, 12], white: [1, 2, 5, 8] }, { red: SY, white: ["Marsanne", "Roussanne"] }),
  entry("Cornas", "Vallée du Rhône", "FR", { red: [5, 8, 18, 25] }, SY, FIRM),
  entry("Côte-Rôtie", "Vallée du Rhône", "FR", { red: [5, 8, 18, 25] }, ["Syrah", "Viognier"], { body: 3 }),
  entry("Condrieu", "Vallée du Rhône", "FR", { white: [0, 1, 4, 6] }, ["Viognier"], { body: 3, acidity: 1 }),
  entry("Châteauneuf-du-Pape", "Vallée du Rhône", "FR", { red: [4, 6, 15, 20], white: [1, 3, 8, 12] }, { red: GSM, white: ["Grenache blanc", "Clairette", "Roussanne"] }, { body: 3 }),
  entry("Gigondas", "Vallée du Rhône", "FR", { red: [3, 5, 12, 16] }, GSM, FIRM),
  entry("Vacqueyras", "Vallée du Rhône", "FR", { red: [3, 4, 10, 14] }, GSM, { body: 3 }),
  entry("Rasteau", "Vallée du Rhône", "FR", { red: [3, 4, 10, 14] }, GSM, { body: 3 }),
  entry("Cairanne", "Vallée du Rhône", "FR", { red: [2, 4, 8, 12] }, GSM),
  entry("Lirac", "Vallée du Rhône", "FR", { red: [2, 4, 8, 12], rose: true }, GSM),
  entry("Tavel", "Vallée du Rhône", "FR", { rose: [0, 1, 2, 4] }, ["Grenache", "Cinsault"], { body: 2 }),
  entry("Ventoux", "Vallée du Rhône", "FR", { red: [1, 2, 4, 6], rose: true }, GSM, { tannin: 1 }),
  entry("Luberon", "Vallée du Rhône", "FR", { red: [1, 2, 4, 6], rose: true, white: [0, 1, 2, 3] }, GSM),
  entry("Costières de Nîmes", "Vallée du Rhône", "FR", { red: [1, 2, 5, 8], rose: true }, GSM),
  entry("Muscat de Beaumes-de-Venise", "Vallée du Rhône", "FR", { sweet: [0, 1, 3, 5] }, ["Muscat à petits grains"], { body: 2 }),
  entry("Clairette de Die", "Vallée du Rhône", "FR", { sparkling: [0, 0, 1, 2] }, ["Muscat", "Clairette"], { sweetness: 2 }),
  // Loire
  entry("Muscadet Sèvre et Maine", "Loire", "FR", { white: [0, 1, 3, 6] }, ["Melon de Bourgogne"], { acidity: 3, body: 1 }, ["muscadet"]),
  entry("Sancerre", "Loire", "FR", { white: [1, 2, 4, 7], red: [1, 2, 5, 8], rose: true }, { white: SB, red: PN, rose: PN }, { acidity: 3, tannin: 1 }),
  entry("Pouilly-Fumé", "Loire", "FR", { white: [1, 2, 5, 8] }, SB, { acidity: 3 }, ["blanc fume de pouilly"]),
  entry("Menetou-Salon", "Loire", "FR", { white: [0, 1, 3, 5], red: [1, 2, 4, 6] }, { white: SB, red: PN }, { acidity: 3 }),
  entry("Quincy", "Loire", "FR", { white: [0, 1, 2, 4] }, SB, { acidity: 3, body: 1 }),
  entry("Reuilly", "Loire", "FR", { white: [0, 1, 2, 4] }, SB, { acidity: 3, body: 1 }),
  entry("Touraine", "Loire", "FR", { white: [0, 1, 2, 4], red: [1, 2, 4, 6] }, { white: SB, red: ["Gamay", "Cabernet franc", "Côt"] }, { acidity: 3 }),
  entry("Cheverny", "Loire", "FR", { white: [0, 1, 2, 4] }, SB, { acidity: 3 }),
  entry("Vouvray", "Loire", "FR", { white: [2, 4, 15, 25], sweet: [5, 10, 30, 50], sparkling: [0, 1, 4, 8] }, CHENIN, { acidity: 3 }),
  entry("Montlouis-sur-Loire", "Loire", "FR", { white: [2, 4, 12, 20], sparkling: [0, 1, 4, 6] }, CHENIN, { acidity: 3 }),
  entry("Savennières", "Loire", "FR", { white: [3, 5, 15, 25] }, CHENIN, { acidity: 3, body: 3 }),
  entry("Coteaux du Layon", "Loire", "FR", { sweet: [3, 5, 15, 25] }, CHENIN, { acidity: 3 }),
  entry("Bonnezeaux", "Loire", "FR", { sweet: [5, 8, 25, 40] }, CHENIN, { acidity: 3 }),
  entry("Quarts de Chaume", "Loire", "FR", { sweet: [5, 8, 25, 40] }, CHENIN, { acidity: 3 }),
  entry("Anjou", "Loire", "FR", { red: [1, 2, 4, 6], white: [1, 2, 6, 10] }, { red: CF, white: CHENIN }),
  entry("Rosé d'Anjou", "Loire", "FR", { rose: [0, 0, 1, 2] }, ["Grolleau", "Cabernet franc"], { sweetness: 1 }),
  entry("Cabernet d'Anjou", "Loire", "FR", { rose: [0, 0, 2, 3] }, CF, { sweetness: 1 }),
  entry("Saumur", "Loire", "FR", { red: [1, 3, 6, 10], white: [1, 2, 6, 10], sparkling: [0, 1, 3, 5] }, { red: CF, white: CHENIN, sparkling: CHENIN }),
  entry("Saumur-Champigny", "Loire", "FR", { red: [1, 3, 7, 10] }, CF),
  entry("Chinon", "Loire", "FR", { red: [2, 4, 10, 15] }, CF),
  entry("Bourgueil", "Loire", "FR", { red: [2, 4, 10, 15] }, CF, { tannin: 3 }),
  entry("Saint-Nicolas-de-Bourgueil", "Loire", "FR", { red: [1, 3, 7, 10] }, CF),
  entry("Crémant de Loire", "Loire", "FR", { sparkling: [0, 1, 3, 5] }, ["Chenin blanc", "Chardonnay", "Cabernet franc"]),
  // Alsace
  entry("Alsace", "Alsace", "FR", { white: [1, 2, 6, 10], red: [1, 2, 4, 6] }, { white: ["Riesling", "Gewurztraminer", "Pinot gris", "Sylvaner", "Pinot blanc", "Muscat"], red: PN }, { acidity: 3 }, ["vin d alsace"]),
  entry("Alsace Grand Cru", "Alsace", "FR", { white: [3, 5, 15, 20] }, ["Riesling", "Gewurztraminer", "Pinot gris", "Muscat"], { acidity: 3, body: 3 }),
  entry("Crémant d'Alsace", "Alsace", "FR", { sparkling: [0, 1, 3, 5] }, ["Pinot blanc", "Chardonnay", "Riesling", "Pinot noir"]),
  // Champagne
  entry("Champagne", "Champagne", "FR", { sparkling: [0, 1, 4, 8] }, CHAMP, {}, ["champagne brut"]),
  entry("Coteaux Champenois", "Champagne", "FR", { red: [2, 3, 6, 10], white: [1, 2, 5, 8] }, { red: PN, white: CH }, { acidity: 3 }),
  // Provence and Corsica
  entry("Côtes de Provence", "Provence", "FR", { rose: [0, 0, 1, 2], red: [2, 3, 6, 10], white: [0, 1, 2, 3] }, { rose: ["Grenache", "Cinsault", "Syrah"], red: GSM, white: ["Rolle"] }),
  entry("Coteaux d'Aix-en-Provence", "Provence", "FR", { rose: [0, 0, 1, 2], red: [2, 3, 6, 9] }, GSM),
  entry("Bandol", "Provence", "FR", { red: [5, 8, 15, 20], rose: [0, 1, 3, 5], white: [1, 2, 4, 6] }, { red: ["Mourvèdre", "Grenache"], rose: ["Mourvèdre", "Cinsault"], white: ["Clairette", "Ugni blanc"] }, FIRM),
  entry("Cassis", "Provence", "FR", { white: [0, 1, 3, 5] }, ["Marsanne", "Clairette"]),
  entry("Patrimonio", "Corse", "FR", { red: [2, 4, 8, 12], white: [1, 2, 4, 6], rose: true }, { red: ["Nielluccio"], white: ["Vermentino"], rose: ["Nielluccio"] }),
  entry("Ajaccio", "Corse", "FR", { red: [2, 3, 6, 10], rose: true }, ["Sciaccarellu"]),
  // Languedoc-Roussillon
  entry("Languedoc", "Languedoc-Roussillon", "FR", { red: [1, 2, 5, 8], white: [0, 1, 2, 4], rose: true }, GSM, {}, ["coteaux du languedoc"]),
  entry("Pic Saint-Loup", "Languedoc-Roussillon", "FR", { red: [2, 3, 7, 10] }, GSM),
  entry("Terrasses du Larzac", "Languedoc-Roussillon", "FR", { red: [2, 4, 8, 12] }, GSM, { body: 3 }),
  entry("Faugères", "Languedoc-Roussillon", "FR", { red: [2, 3, 7, 10] }, ["Syrah", "Grenache", "Carignan"]),
  entry("Saint-Chinian", "Languedoc-Roussillon", "FR", { red: [2, 3, 7, 10] }, ["Syrah", "Grenache", "Carignan"]),
  entry("Minervois", "Languedoc-Roussillon", "FR", { red: [1, 3, 6, 9] }, ["Syrah", "Grenache", "Carignan"]),
  entry("Corbières", "Languedoc-Roussillon", "FR", { red: [1, 3, 6, 9] }, ["Carignan", "Grenache", "Syrah"]),
  entry("Fitou", "Languedoc-Roussillon", "FR", { red: [2, 3, 7, 10] }, ["Carignan", "Grenache"], { body: 3 }),
  entry("Picpoul de Pinet", "Languedoc-Roussillon", "FR", { white: [0, 0, 1, 3] }, ["Piquepoul"], { acidity: 3, body: 1 }),
  entry("Crémant de Limoux", "Languedoc-Roussillon", "FR", { sparkling: [0, 1, 3, 5] }, ["Chardonnay", "Chenin blanc"]),
  entry("Blanquette de Limoux", "Languedoc-Roussillon", "FR", { sparkling: [0, 0, 2, 3] }, ["Mauzac"]),
  entry("Côtes du Roussillon", "Languedoc-Roussillon", "FR", { red: [1, 2, 5, 8], rose: true, white: [0, 1, 2, 3] }, GSM),
  entry("Côtes du Roussillon Villages", "Languedoc-Roussillon", "FR", { red: [2, 4, 8, 12] }, GSM, { body: 3 }),
  entry("Collioure", "Languedoc-Roussillon", "FR", { red: [2, 4, 8, 12], rose: true }, GSM, { body: 3 }),
  entry("Banyuls", "Languedoc-Roussillon", "FR", { fortified: [0, 3, 20, 40] }, ["Grenache"]),
  entry("Maury", "Languedoc-Roussillon", "FR", { fortified: [0, 3, 20, 40] }, ["Grenache"]),
  entry("Rivesaltes", "Languedoc-Roussillon", "FR", { fortified: [0, 3, 20, 40] }, ["Grenache"]),
  entry("Muscat de Rivesaltes", "Languedoc-Roussillon", "FR", { sweet: [0, 1, 3, 5] }, ["Muscat"], { body: 2 }),
  // Sud-Ouest
  entry("Cahors", "Sud-Ouest", "FR", { red: [3, 6, 12, 20] }, ["Malbec"], FIRM),
  entry("Madiran", "Sud-Ouest", "FR", { red: [4, 6, 15, 20] }, ["Tannat"], FIRM),
  entry("Jurançon", "Sud-Ouest", "FR", { sweet: [2, 4, 15, 20], white: [1, 2, 5, 8] }, ["Petit manseng", "Gros manseng"], { acidity: 3 }),
  entry("Gaillac", "Sud-Ouest", "FR", { red: [1, 2, 5, 8], white: [0, 1, 3, 5] }, { red: ["Braucol", "Duras", "Syrah"], white: ["Mauzac", "Len de l'El"] }),
  entry("Bergerac", "Sud-Ouest", "FR", { red: [1, 2, 5, 8], white: [0, 1, 2, 4] }, { red: BX_RED, white: BX_WHITE }),
  entry("Pécharmant", "Sud-Ouest", "FR", { red: [3, 5, 10, 15] }, BX_RED, { tannin: 3 }),
  entry("Monbazillac", "Sud-Ouest", "FR", { sweet: [2, 4, 12, 20] }, SWEET_BX),
  entry("Buzet", "Sud-Ouest", "FR", { red: [2, 3, 6, 10] }, BX_RED),
  entry("Fronton", "Sud-Ouest", "FR", { red: [1, 2, 4, 6], rose: true }, ["Négrette"], { tannin: 1 }),
  entry("Irouléguy", "Sud-Ouest", "FR", { red: [3, 5, 10, 15] }, ["Tannat", "Cabernet franc"], FIRM),
  entry("Côtes de Gascogne", "Sud-Ouest", "FR", { white: [0, 0, 1, 2], rose: true }, ["Colombard", "Ugni blanc", "Gros manseng"], { acidity: 3, body: 1 }),
  // Jura and Savoie
  entry("Arbois", "Jura", "FR", { red: [2, 4, 10, 15], white: [2, 4, 10, 15] }, { red: ["Poulsard", "Trousseau", "Pinot noir"], white: ["Chardonnay", "Savagnin"] }, { tannin: 1 }),
  entry("Côtes du Jura", "Jura", "FR", { red: [2, 3, 8, 12], white: [2, 4, 10, 15] }, { red: ["Poulsard", "Trousseau", "Pinot noir"], white: ["Chardonnay", "Savagnin"] }),
  entry("Château-Chalon", "Jura", "FR", { white: [8, 15, 50, 80] }, ["Savagnin"], { body: 3, acidity: 3 }, ["vin jaune"]),
  entry("Crémant du Jura", "Jura", "FR", { sparkling: [0, 1, 3, 5] }, ["Chardonnay", "Pinot noir"]),
  entry("Savoie", "Savoie", "FR", { white: [0, 0, 2, 3], red: [1, 2, 4, 6] }, { white: ["Jacquère"], red: ["Mondeuse", "Gamay"] }, { acidity: 3, body: 1 }, ["vin de savoie", "apremont", "abymes", "chignin"]),
  entry("Roussette de Savoie", "Savoie", "FR", { white: [1, 2, 5, 8] }, ["Altesse"], { acidity: 3 }),
  // Spain
  entry("Rioja", "Rioja", "ES", { red: [2, 4, 10, 15], white: [1, 2, 4, 8] }, { red: ["Tempranillo", "Garnacha"], white: ["Viura"] }),
  entry("Ribera del Duero", "Castilla y León", "ES", { red: [3, 5, 12, 18] }, ["Tempranillo"], FIRM),
  entry("Priorat", "Catalunya", "ES", { red: [4, 6, 15, 20] }, ["Garnacha", "Cariñena"], FIRM),
  entry("Rías Baixas", "Galicia", "ES", { white: [0, 1, 2, 4] }, ["Albariño"], { acidity: 3, body: 1 }),
  entry("Cava", "Catalunya", "ES", { sparkling: [0, 0, 2, 4] }, ["Macabeo", "Xarel·lo", "Parellada"]),
  entry("Jerez", "Andalucía", "ES", { fortified: [0, 0, 5, 10] }, ["Palomino"], { sweetness: 0, acidity: 2 }, ["sherry", "xeres"]),
  // Italy
  entry("Chianti", "Toscana", "IT", { red: [1, 2, 5, 8] }, ["Sangiovese"], { acidity: 3 }),
  entry("Chianti Classico", "Toscana", "IT", { red: [2, 4, 10, 15] }, ["Sangiovese"], { acidity: 3 }),
  entry("Brunello di Montalcino", "Toscana", "IT", { red: [6, 10, 20, 30] }, ["Sangiovese"], { acidity: 3, ...FIRM }),
  entry("Vino Nobile di Montepulciano", "Toscana", "IT", { red: [3, 5, 12, 18] }, ["Sangiovese"], { acidity: 3 }),
  entry("Barolo", "Piemonte", "IT", { red: [6, 10, 25, 35] }, ["Nebbiolo"], { acidity: 3, ...FIRM }),
  entry("Barbaresco", "Piemonte", "IT", { red: [5, 8, 18, 25] }, ["Nebbiolo"], { acidity: 3, ...FIRM }),
  entry("Barbera d'Asti", "Piemonte", "IT", { red: [1, 2, 5, 8] }, ["Barbera"], { acidity: 3, tannin: 1 }),
  entry("Amarone della Valpolicella", "Veneto", "IT", { red: [5, 8, 20, 30] }, ["Corvina", "Rondinella"], { body: 3 }),
  entry("Valpolicella", "Veneto", "IT", { red: [0, 1, 3, 5] }, ["Corvina", "Rondinella"], { body: 1, tannin: 1 }),
  entry("Soave", "Veneto", "IT", { white: [0, 1, 3, 5] }, ["Garganega"]),
  entry("Prosecco", "Veneto", "IT", { sparkling: [0, 0, 1, 2] }, ["Glera"], { sweetness: 1 }),
  entry("Franciacorta", "Lombardia", "IT", { sparkling: [0, 2, 6, 10] }, ["Chardonnay", "Pinot nero"]),
  entry("Montepulciano d'Abruzzo", "Abruzzo", "IT", { red: [1, 2, 5, 8] }, ["Montepulciano"]),
  entry("Primitivo di Manduria", "Puglia", "IT", { red: [1, 3, 6, 10] }, ["Primitivo"], { body: 3, acidity: 1 }),
  // Portugal
  entry("Porto", "Douro", "PT", { fortified: [0, 3, 20, 40] }, ["Touriga Nacional", "Touriga Franca"], {}, ["port wine", "porto tawny", "porto ruby", "tawny port", "ruby port"]),
  entry("Douro", "Douro", "PT", { red: [2, 4, 10, 15], white: [1, 2, 4, 6] }, { red: ["Touriga Nacional", "Touriga Franca"], white: ["Rabigato", "Viosinho"] }, { body: 3 }),
  entry("Vinho Verde", "Minho", "PT", { white: [0, 0, 1, 2] }, ["Loureiro", "Alvarinho"], { acidity: 3, body: 1 }),
  entry("Madeira", "Madeira", "PT", { fortified: [0, 5, 50, 100] }, ["Sercial", "Verdelho", "Boal", "Malvasia"], { acidity: 3 }, ["madere"]),
  // Elsewhere
  entry("Mosel", "Mosel", "DE", { white: [2, 4, 15, 25] }, ["Riesling"], { acidity: 3, body: 1 }, ["moselle"]),
  entry("Rheingau", "Rheingau", "DE", { white: [2, 4, 12, 20] }, ["Riesling"], { acidity: 3 }),
  entry("Tokaji", "Tokaj", "HU", { sweet: [3, 6, 30, 50] }, ["Furmint", "Hárslevelű"], { acidity: 3 }, ["tokaji aszu", "tokay"]),
  entry("Napa Valley", "California", "US", { red: [3, 5, 12, 18], white: [1, 2, 5, 8] }, { red: ["Cabernet sauvignon"], white: CH }, { body: 3 }),
  entry("Marlborough", "Marlborough", "NZ", { white: [0, 1, 2, 4], red: [1, 2, 5, 8] }, { white: SB, red: PN }, { acidity: 3 }),
  entry("Mendoza", "Mendoza", "AR", { red: [1, 3, 6, 10] }, ["Malbec"], { body: 3 }),
  entry("Barossa Valley", "South Australia", "AU", { red: [2, 4, 10, 15] }, ["Shiraz"], { body: 3 }),
];

/** Lower case, no accents, no punctuation: "Saint-Émilion 1er" → "saint emilion premier". */
export function foldAppellation(value: string): string {
  return ` ${value} `
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/[’'`´.\-_/,;:()«»"]/g, " ")
    .replace(/\s(st|ste)\s/g, " saint ")
    .replace(/\s1(er|e|re)?\s/g, " premier ")
    .replace(/\s+/g, " ")
    .trim();
}

const index = APPELLATIONS.flatMap((appellation) =>
  [appellation.name, ...appellation.aliases].map((name) => ({ key: ` ${foldAppellation(name)} `, appellation })),
).sort((a, b) => b.key.length - a.key.length);

export const appellationById = (id: string | undefined) =>
  id ? APPELLATIONS.find((appellation) => appellation.id === id) : undefined;

/** The most specific appellation named in a text ("Chablis 1er cru" beats "Chablis"), if any. */
export function findAppellation(text: string): Appellation | undefined {
  const folded = ` ${foldAppellation(text)} `;
  return index.find(({ key }) => folded.includes(key))?.appellation;
}

/** Suggestions while typing, best first. */
export function searchAppellations(query: string, limit = 8): Appellation[] {
  const folded = foldAppellation(query);
  if (folded.length < 2) return [];
  const seen = new Set<string>();
  const starts: Appellation[] = [], contains: Appellation[] = [];
  for (const { key, appellation } of index) {
    if (seen.has(appellation.id)) continue;
    const trimmed = key.trim();
    if (trimmed.startsWith(folded)) {
      starts.push(appellation);
      seen.add(appellation.id);
    } else if (trimmed.includes(folded)) {
      contains.push(appellation);
      seen.add(appellation.id);
    }
  }
  return [...starts, ...contains].slice(0, limit);
}

export function tasteProfile(color: WineColor, appellation?: Appellation): TasteProfile {
  const profile = { ...DEFAULT_PROFILES[color], ...(appellation?.profile ?? {}) };
  // Firmness written for a red never applies to the white or rosé of the same appellation.
  if (color !== "red" && color !== "fortified") profile.tannin = 0;
  if (color !== "sweet" && color !== "fortified" && appellation?.profile.sweetness === undefined) profile.sweetness = DEFAULT_PROFILES[color].sweetness;
  return profile;
}

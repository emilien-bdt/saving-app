// Recipes: reading an ingredient line, scaling, step timers, filters. Pure functions.

import { cleanDishName, dishKey } from "./dish-key";
import { formatQuantity, ingredientKey, type Unit } from "./ingredients";

export const RECIPE_TYPES = [
  { id: "STARTER", label: "Entrée" },
  { id: "MAIN", label: "Plat" },
  { id: "DESSERT", label: "Dessert" },
  { id: "OTHER", label: "Autre" },
] as const;
export type RecipeType = (typeof RECIPE_TYPES)[number]["id"];

export const DIFFICULTIES = [
  { id: "EASY", label: "Facile" },
  { id: "MEDIUM", label: "Moyen" },
  { id: "HARD", label: "Difficile" },
] as const;
export type Difficulty = (typeof DIFFICULTIES)[number]["id"];

export const DIETS = [
  { id: "vegetarian", label: "Végétarien" },
  { id: "glutenFree", label: "Sans gluten" },
  { id: "lactoseFree", label: "Sans lactose" },
] as const;
export type Diet = (typeof DIETS)[number]["id"];

export type RecipeUnit = Unit | "TBSP" | "TSP" | "PINCH";

export type RecipeIngredient = {
  name: string;
  /** null = no quantity ("sel, poivre"). */
  amount: number | null;
  unit: RecipeUnit;
};

/* ---------- Reading "200 g de comté râpé" ---------- */

const FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 0.33, "⅔": 0.67 };
const WORD_NUMBERS: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, demi: 0.5 };

const DECIMAL = "\\d+(?:[.,]\\d+)?";
const NUMBER = `\\d+\\s*[½¼¾⅓⅔]|[½¼¾⅓⅔]|\\d+\\s+\\d/\\d|\\d+/\\d+|${DECIMAL}`;
// Longest spellings first. "\b" does not work after an accented letter, hence the lookahead.
const UNIT_WORDS: readonly [string, RecipeUnit, number][] = [
  ["(?:cuill(?:è|e)res?|cuil\\.?|c\\.?)\\s*(?:à|a)\\s*(?:soupe|s\\.?)|càs|cas|cs", "TBSP", 1],
  ["(?:cuill(?:è|e)res?|cuil\\.?|c\\.?)\\s*(?:à|a)\\s*(?:caf(?:é|e)|c\\.?)|càc|cac|cc", "TSP", 1],
  ["pinc(?:é|e)es?", "PINCH", 1],
  ["kilos?|kg", "G", 1000],
  ["grammes?|gr|g", "G", 1],
  ["litres?|l", "ML", 1000],
  ["cl", "ML", 10],
  ["ml", "ML", 1],
];
const ANY_UNIT = UNIT_WORDS.map(([source]) => source).join("|");
const END = "(?![\\p{L}\\d])";

const LEADING = new RegExp(`^(${NUMBER})(?:\\s*(?:-|à)\\s*(${DECIMAL}))?\\s*(?:(${ANY_UNIT})${END})?\\s*(.*)$`, "iu");
const LEADING_WORD = new RegExp(`^(une?|deux|trois|quatre|cinq|six|demi)(?:\\s+|-)(?:(${ANY_UNIT})${END})?\\s*(.+)$`, "iu");
const TRAILING = new RegExp(`^(.+?)\\s*[:(]?\\s*(${NUMBER})\\s*(${ANY_UNIT})${END}\\)?$`, "iu");
const TRAILING_TIMES = /^(.+?)\s*[x×]\s*(\d+(?:[.,]\d+)?)$/iu;

const round2 = (value: number) => Math.round(value * 100) / 100;

function toNumber(text: string): number {
  const mixed = /^(\d+)?\s*([½¼¾⅓⅔])$/u.exec(text);
  if (mixed) return Number(mixed[1] ?? 0) + (FRACTIONS[mixed[2] ?? ""] ?? 0);
  const fraction = /^(?:(\d+)\s+)?(\d+)\/(\d+)$/.exec(text);
  if (fraction) return Number(fraction[1] ?? 0) + (Number(fraction[3]) === 0 ? 0 : Number(fraction[2]) / Number(fraction[3]));
  return Number(text.replace(",", "."));
}

function toUnit(word: string | undefined): { unit: RecipeUnit; factor: number } {
  const found = word ? UNIT_WORDS.find(([source]) => new RegExp(`^(?:${source})$`, "iu").test(word)) : undefined;
  return found ? { unit: found[1], factor: found[2] } : { unit: "PIECE", factor: 1 };
}

function build(rawName: string, value: number, unitWord: string | undefined): RecipeIngredient | null {
  const name = cleanDishName(rawName.replace(/^(?:de\s+|d['’]\s*)/iu, ""));
  if (!name) return null;
  const { unit, factor } = toUnit(unitWord);
  const amount = round2(value * factor);
  return { name, amount: Number.isFinite(amount) && amount > 0 ? amount : null, unit };
}

/** "200 g de comté" → Comté 200 g ; "1/2 oignon" → Oignon ½ ; "sel" → Sel. null for an empty line. */
export function parseRecipeIngredient(raw: string): RecipeIngredient | null {
  const text = raw.replace(/^\s*[-•*·]\s*/, "").replace(/\s+/g, " ").trim();
  if (!text) return null;
  const leading = LEADING.exec(text);
  if (leading) {
    // "2-3 carottes": buy enough for the larger number.
    const parsed = build(leading[4] ?? "", leading[2] ? toNumber(leading[2]) : toNumber(leading[1] ?? ""), leading[3]);
    if (parsed) return parsed;
  }
  const word = LEADING_WORD.exec(text);
  if (word) return build(word[3] ?? "", WORD_NUMBERS[(word[1] ?? "").toLowerCase()] ?? 1, word[2]);
  const times = TRAILING_TIMES.exec(text);
  if (times) return build(times[1] ?? "", toNumber(times[2] ?? ""), undefined);
  const trailing = TRAILING.exec(text);
  if (trailing) return build(trailing[1] ?? "", toNumber(trailing[2] ?? ""), trailing[3]);
  return { name: cleanDishName(text), amount: null, unit: "PIECE" };
}

/* ---------- Showing and scaling ---------- */

const NICE_PARTS: readonly [number, string][] = [
  [0, ""],
  [0.25, "¼"],
  [1 / 3, "⅓"],
  [0.5, "½"],
  [2 / 3, "⅔"],
  [0.75, "¾"],
  [1, ""],
];

/** 1.5 → "1½"; never "0". */
function niceNumber(value: number): string {
  const safe = Math.max(value, 0.25);
  const whole = Math.floor(safe);
  const rest = safe - whole;
  const [part, glyph] = NICE_PARTS.reduce((best, item) => (Math.abs(item[0] - rest) < Math.abs(best[0] - rest) ? item : best));
  const units = part === 1 ? whole + 1 : whole;
  return units === 0 ? glyph : `${units}${glyph}`;
}

/** "600 g", "40 cl", "×1½", "2 c. à soupe", "" when there is no quantity. */
export function formatRecipeAmount(amount: number | null, unit: RecipeUnit): string {
  if (amount === null) return "";
  switch (unit) {
    case "G":
    case "ML":
      return formatQuantity(Math.max(1, Math.round(amount)), unit);
    case "TBSP":
      return `${niceNumber(amount)} c. à soupe`;
    case "TSP":
      return `${niceNumber(amount)} c. à café`;
    case "PINCH": {
      const count = Math.max(1, Math.round(amount));
      return `${count} pincée${count > 1 ? "s" : ""}`;
    }
    case "PIECE":
      return `×${niceNumber(amount)}`;
  }
}

/** Editable text of a line: parseRecipeIngredient reads it back to the same ingredient. */
export function recipeIngredientText({ name, amount, unit }: RecipeIngredient): string {
  if (amount === null) return name;
  const plain = (value: number) => String(round2(value)).replace(".", ",");
  if (unit === "PIECE") return `${plain(amount)} ${name}`;
  if (unit === "ML") return amount % 10 === 0 ? `${amount / 10} cl ${name}` : `${plain(amount)} ml ${name}`;
  const label = { G: "g", TBSP: "c. à soupe", TSP: "c. à café", PINCH: amount > 1 ? "pincées" : "pincée" }[unit];
  return `${plain(amount)} ${label} ${name}`;
}

export function scaleAmount(amount: number | null, from: number, to: number): number | null {
  return amount === null ? null : (amount * to) / from;
}

/** Servings of a planned meal (ingredients of a household dish are for a meal for 2). */
export const MEAL_SERVINGS = 2;

/** A recipe line as an ingredient of a household dish: whole numbers, in pieces, g or ml. */
export function toDishAmount(item: RecipeIngredient, servings: number): { amount: number | null; unit: Unit } {
  const scaled = scaleAmount(item.amount, servings, MEAL_SERVINGS);
  const whole = (value: number | null) => (value === null ? null : Math.max(1, Math.ceil(round2(value))));
  if (item.unit === "TBSP") return { amount: whole(scaled === null ? null : scaled * 15), unit: "ML" };
  if (item.unit === "TSP") return { amount: whole(scaled === null ? null : scaled * 5), unit: "ML" };
  if (item.unit === "PINCH") return { amount: null, unit: "G" };
  return { amount: whole(scaled), unit: item.unit };
}

/** 75 → "1 h 15", 60 → "1 h", 20 → "20 min". */
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, "0")}`;
}

/* ---------- Cooking mode ---------- */

/** First duration written in a step: "mijoter 20 min", "1 h 30", "10 à 12 minutes" (the shortest). null = none. */
export function stepTimerSeconds(step: string): number | null {
  const hours = /(\d+)\s*(?:heures?|h)(?![\p{L}])\s*(\d{1,2})?/iu.exec(step);
  const minutes = /(\d+)(?:\s*(?:-|à|ou)\s*\d+)?\s*(?:minutes?|min|mn)(?![\p{L}])/iu.exec(step);
  const seconds = /(\d+)\s*(?:secondes?|sec|s)(?![\p{L}])/iu.exec(step);
  const first = [hours, minutes, seconds].filter((match) => match !== null).sort((a, b) => a.index - b.index)[0];
  if (!first) return null;
  const value = Number(first[1]);
  const total = first === hours ? value * 3600 + Number(first[2] ?? 0) * 60 : first === minutes ? value * 60 : value;
  return total > 0 && total <= 24 * 3600 ? total : null;
}

const words = (text: string) =>
  ingredientKey(text.replace(/[’']/g, " "))
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 2 && !["les", "des", "aux", "avec", "sans", "pour", "frais", "fraiche"].includes(word));

/** Ingredients a step talks about: all the words of its name, or one that no other ingredient has. */
export function ingredientsOfStep<T extends { name: string }>(step: string, ingredients: readonly T[]): T[] {
  const said = new Set(words(step));
  const names = ingredients.map((item) => new Set(words(item.name)));
  return ingredients.filter((_, index) => {
    const mine = [...(names[index] ?? [])];
    if (mine.length === 0) return false;
    if (mine.every((word) => said.has(word))) return true;
    return mine.some((word) => said.has(word) && !names.some((other, otherIndex) => otherIndex !== index && other.has(word)));
  });
}

/* ---------- List filters ---------- */

export const TIME_LIMITS = [20, 45, 60] as const;
export const OWNERS = [
  { id: "all", label: "Toutes" },
  { id: "favorites", label: "Favorites" },
  { id: "mine", label: "Mes recettes" },
] as const;
export const SORTS = [
  { id: "recent", label: "Plus récentes" },
  { id: "fast", label: "Plus rapides" },
  { id: "name", label: "A à Z" },
] as const;

export type RecipeFilters = {
  query: string;
  owner: (typeof OWNERS)[number]["id"];
  types: readonly RecipeType[];
  maxMinutes: number | null;
  difficulties: readonly Difficulty[];
  diets: readonly Diet[];
  sort: (typeof SORTS)[number]["id"];
};

export const NO_FILTERS: RecipeFilters = { query: "", owner: "all", types: [], maxMinutes: null, difficulties: [], diets: [], sort: "recent" };

export type FilterableRecipe = {
  title: string;
  authorName: string;
  ingredientNames: readonly string[];
  mine: boolean;
  favorite: boolean;
  type: RecipeType;
  difficulty: Difficulty;
  diets: readonly Diet[];
  /** Preparation + cooking; null = not given. */
  totalMinutes: number | null;
  /** ISO date-time. */
  createdAt: string;
};

export function filterRecipes<T extends FilterableRecipe>(recipes: readonly T[], filters: RecipeFilters): T[] {
  const terms = dishKey(filters.query).split(" ").filter(Boolean);
  const { maxMinutes } = filters;
  const shown = recipes.filter((recipe) => {
    if (filters.owner === "favorites" && !recipe.favorite) return false;
    if (filters.owner === "mine" && !recipe.mine) return false;
    if (filters.types.length > 0 && !filters.types.includes(recipe.type)) return false;
    if (filters.difficulties.length > 0 && !filters.difficulties.includes(recipe.difficulty)) return false;
    if (!filters.diets.every((diet) => recipe.diets.includes(diet))) return false;
    if (maxMinutes !== null && (recipe.totalMinutes === null || recipe.totalMinutes > maxMinutes)) return false;
    if (terms.length === 0) return true;
    const text = dishKey([recipe.title, recipe.authorName, ...recipe.ingredientNames].join(" "));
    return terms.every((term) => text.includes(term));
  });
  const byName = (a: T, b: T) => a.title.localeCompare(b.title, "fr");
  if (filters.sort === "name") return shown.sort(byName);
  if (filters.sort === "fast") return shown.sort((a, b) => (a.totalMinutes ?? Infinity) - (b.totalMinutes ?? Infinity) || byName(a, b));
  return shown.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || byName(a, b));
}

/** Filters set in the « Filtres » sheet (the badge on its button); search and sort are not counted. */
export function countFilters(filters: RecipeFilters): number {
  return (filters.owner === "all" ? 0 : 1) + filters.types.length + (filters.maxMinutes === null ? 0 : 1) + filters.difficulties.length + filters.diets.length;
}

/** Filters ↔ page address, so that « retour » from a recipe finds the same list. */
export function filtersToSearch(filters: RecipeFilters): string {
  const params = new URLSearchParams();
  if (filters.query.trim()) params.set("q", filters.query);
  if (filters.owner !== "all") params.set("voir", filters.owner);
  if (filters.types.length > 0) params.set("type", filters.types.join(","));
  if (filters.maxMinutes !== null) params.set("temps", String(filters.maxMinutes));
  if (filters.difficulties.length > 0) params.set("difficulte", filters.difficulties.join(","));
  if (filters.diets.length > 0) params.set("regime", filters.diets.join(","));
  if (filters.sort !== "recent") params.set("tri", filters.sort);
  return params.toString();
}

export function filtersFromSearch(params: Pick<URLSearchParams, "get">): RecipeFilters {
  const many = <T extends string>(name: string, known: readonly { id: T }[]): T[] => {
    const asked = (params.get(name) ?? "").split(",");
    return known.map((item) => item.id).filter((id) => asked.includes(id));
  };
  return {
    query: (params.get("q") ?? "").slice(0, 100),
    owner: many("voir", OWNERS)[0] ?? "all",
    types: many("type", RECIPE_TYPES),
    maxMinutes: TIME_LIMITS.find((limit) => String(limit) === params.get("temps")) ?? null,
    difficulties: many("difficulte", DIFFICULTIES),
    diets: many("regime", DIETS),
    sort: many("tri", SORTS)[0] ?? "recent",
  };
}

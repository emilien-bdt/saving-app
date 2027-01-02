import type { MealKind, MealStatus } from "./domain/grid";
import type { Aisle, Unit } from "./domain/ingredients";
import type { Diet, Difficulty, RecipeIngredient, RecipeType } from "./domain/recipes";
import type { MealSlot } from "./domain/week";

/** Meal as the pages and client components see it (plain, serializable). */
export type MealView = {
  dateIso: string;
  slot: MealSlot;
  kind: MealKind;
  dishId: string | null;
  dishName: string | null;
  /** Photo of the dish (null = none). */
  photoUrl: string | null;
  /** Recipe the dish comes from, when the person can open it. */
  recipeId: string | null;
  /** Side items (chips, salade…). */
  sides: SideOption[];
  label: string | null;
  note: string | null;
  status: MealStatus;
};

export type DishOption = { id: string; name: string; count: number };

export type SideOption = { id: string; name: string };

export type DishIngredientView = {
  ingredientId: string;
  name: string;
  /** In `unit`, for one meal for 2; null = not known yet. */
  amount: number | null;
  unit: Unit;
  aisle: Aisle;
  suggested: boolean;
};

export type DishItem = {
  id: string;
  name: string;
  archived: boolean;
  /** Times cooked (leftovers not counted). */
  cooked: number;
  /** Every meal using it (cooked + leftovers). */
  meals: number;
  lastIso: string | null;
  photoUrl: string | null;
  ingredients: DishIngredientView[];
  /** Probably the same dish under another name (domain/ingredients.ts). */
  duplicateOf: { id: string; name: string } | null;
};

export type IngredientOption = { id: string; name: string; unit: Unit; aisle: Aisle; packAmount: number | null };

/** A recipe in the list (/repas/recettes). */
export type RecipeItem = {
  id: string;
  title: string;
  authorName: string;
  ingredientNames: string[];
  mine: boolean;
  favorite: boolean;
  shared: boolean;
  type: RecipeType;
  difficulty: Difficulty;
  diets: Diet[];
  servings: number;
  totalMinutes: number | null;
  createdAt: string;
  photoUrl: string | null;
};

/** What anyone who can open a recipe sees, the public page included. */
export type RecipeContent = {
  title: string;
  authorName: string;
  type: RecipeType;
  difficulty: Difficulty;
  diets: Diet[];
  servings: number;
  prepMinutes: number | null;
  cookMinutes: number | null;
  ingredients: RecipeIngredient[];
  steps: string[];
  photoUrl: string | null;
};

export type RecipeDetail = RecipeContent & {
  id: string;
  mine: boolean;
  favorite: boolean;
  shared: boolean;
  /** Secret of the public link: only given to the author. */
  publicToken: string | null;
};

/** A slot of the coming days, for « Mettre au menu ». */
export type PlannedSlot = { dateIso: string; slot: MealSlot; current: string | null };

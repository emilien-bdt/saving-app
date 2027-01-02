import { z } from "zod";
import { DIFFICULTIES, parseRecipeIngredient, RECIPE_TYPES } from "../domain/recipes";

const ids = <T extends string>(list: readonly { id: T }[]) => list.map((item) => item.id) as [T, ...T[]];

const minutes = z.number({ error: "Durée invalide" }).int("Durée en minutes entières").min(0, "Durée invalide").max(6000, "Durée trop longue").nullable();

export const recipeInputSchema = z
  .object({
    title: z.string().trim().min(1, "Donne un nom à la recette").max(120, "Nom : 120 caractères maximum"),
    type: z.enum(ids(RECIPE_TYPES)),
    difficulty: z.enum(ids(DIFFICULTIES)),
    servings: z.number({ error: "Nombre de personnes invalide" }).int("Nombre de personnes invalide").min(1, "Au moins 1 personne").max(50, "50 personnes maximum"),
    prepMinutes: minutes,
    cookMinutes: minutes,
    vegetarian: z.boolean(),
    glutenFree: z.boolean(),
    lactoseFree: z.boolean(),
    /** One line each, as typed ("200 g de comté râpé"). */
    ingredients: z
      .array(z.string().max(200, "Ingrédient trop long"))
      .max(60, "60 ingrédients maximum")
      .transform((lines) => lines.map(parseRecipeIngredient).filter((item) => item !== null))
      .refine((items) => items.every((item) => item.name.length <= 80), "Ingrédient trop long (80 caractères maximum)")
      .refine((items) => items.every((item) => item.amount === null || item.amount < 1_000_000), "Quantité trop grande"),
    steps: z
      .array(z.string().trim().max(2000, "Étape : 2000 caractères maximum"))
      .max(40, "40 étapes maximum")
      .transform((steps) => steps.filter((step) => step !== "")),
    shared: z.boolean(),
  })
  .refine((recipe) => recipe.ingredients.length > 0 || recipe.steps.length > 0, { message: "Ajoute au moins un ingrédient ou une étape", path: ["ingredients"] });

export type RecipeInput = z.input<typeof recipeInputSchema>;
export type RecipeData = z.output<typeof recipeInputSchema>;

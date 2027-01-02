import { randomBytes } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { requireSession } from "@/shared/auth/server";
import { db } from "@/shared/lib/db";
import { cleanDishName, dishKey } from "../domain/dish-key";
import { guessAisle, ingredientKey } from "../domain/ingredients";
import type { RecipeViewer } from "../domain/recipe-access";
import { DIETS, type Diet, toDishAmount } from "../domain/recipes";
import type { RecipeData } from "../schemas/recipe";
import type { RecipeContent, RecipeDetail, RecipeItem } from "../view-models";

/** Same rule as domain/recipe-access.ts canOpenRecipe. */
function visibleTo({ userId, householdId }: RecipeViewer): Prisma.RepasRecipeWhereInput {
  return { OR: [{ authorId: userId }, { author: { householdId } }, { shared: true, author: { active: true } }] };
}

const recipePhotoUrl = (id: string, updatedAt: Date) => `/repas/recettes/photo/${id}?v=${updatedAt.getTime()}`;
const publicPhotoUrl = (token: string, updatedAt: Date) => `/recette/${token}/photo?v=${updatedAt.getTime()}`;

const dietsOf = (row: Record<Diet, boolean>): Diet[] => DIETS.map((diet) => diet.id).filter((id) => row[id]);

/** Every recipe the person can open, without its steps. */
export async function getRecipeItems(): Promise<RecipeItem[]> {
  const scope = await requireSession();
  const rows = await db.repasRecipe.findMany({
    where: visibleTo(scope),
    omit: { steps: true, publicToken: true },
    include: {
      author: { select: { name: true } },
      photo: { select: { updatedAt: true } },
      ingredients: { select: { name: true }, orderBy: { sortOrder: "asc" } },
      favorites: { where: { userId: scope.userId }, select: { userId: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    authorName: row.author.name,
    ingredientNames: row.ingredients.map((item) => item.name),
    mine: row.authorId === scope.userId,
    favorite: row.favorites.length > 0,
    shared: row.shared,
    type: row.type,
    difficulty: row.difficulty,
    diets: dietsOf(row),
    servings: row.servings,
    totalMinutes: row.prepMinutes === null && row.cookMinutes === null ? null : (row.prepMinutes ?? 0) + (row.cookMinutes ?? 0),
    createdAt: row.createdAt.toISOString(),
    photoUrl: row.photo ? recipePhotoUrl(row.id, row.photo.updatedAt) : null,
  }));
}

const contentInclude = {
  author: { select: { name: true } },
  photo: { select: { updatedAt: true } },
  ingredients: { select: { name: true, amount: true, unit: true }, orderBy: { sortOrder: "asc" } },
} as const satisfies Prisma.RepasRecipeInclude;

function toContent(row: Prisma.RepasRecipeGetPayload<{ include: typeof contentInclude }>, photoUrl: string | null): RecipeContent {
  return {
    title: row.title,
    authorName: row.author.name,
    type: row.type,
    difficulty: row.difficulty,
    diets: dietsOf(row),
    servings: row.servings,
    prepMinutes: row.prepMinutes,
    cookMinutes: row.cookMinutes,
    ingredients: row.ingredients.map((item) => ({ name: item.name, amount: item.amount?.toNumber() ?? null, unit: item.unit })),
    steps: row.steps,
    photoUrl,
  };
}

export async function getRecipe(id: string): Promise<RecipeDetail | null> {
  const scope = await requireSession();
  const row = await db.repasRecipe.findFirst({
    where: { id, AND: visibleTo(scope) },
    include: { ...contentInclude, favorites: { where: { userId: scope.userId }, select: { userId: true } } },
  });
  if (!row) return null;
  const mine = row.authorId === scope.userId;
  return {
    ...toContent(row, row.photo ? recipePhotoUrl(row.id, row.photo.updatedAt) : null),
    id: row.id,
    mine,
    favorite: row.favorites.length > 0,
    shared: row.shared,
    publicToken: mine ? row.publicToken : null,
  };
}

/** Recipe behind a public link. No session: the secret in the address is the permission. */
export async function getPublicRecipe(token: string): Promise<RecipeContent | null> {
  const row = await db.repasRecipe.findFirst({ where: { publicToken: token, author: { active: true } }, include: contentInclude });
  return row ? toContent(row, row.photo ? publicPhotoUrl(token, row.photo.updatedAt) : null) : null;
}

const photoSelect = { mimeType: true, data: true } as const;

export async function getRecipePhoto(recipeId: string) {
  const scope = await requireSession();
  return db.repasRecipePhoto.findFirst({ where: { recipeId, recipe: visibleTo(scope) }, select: photoSelect });
}

export async function getPublicRecipePhoto(token: string) {
  return db.repasRecipePhoto.findFirst({ where: { recipe: { publicToken: token, author: { active: true } } }, select: photoSelect });
}

/** Creates (id = null) or updates one of the person's own recipes. Returns its id, null when it is not theirs. */
export async function saveRecipe(id: string | null, data: RecipeData): Promise<string | null> {
  const { userId } = await requireSession();
  const { ingredients, ...recipe } = data;
  const rows = ingredients.map((item, sortOrder) => ({ ...item, sortOrder }));
  return db.$transaction(async (tx) => {
    if (id === null) return (await tx.repasRecipe.create({ data: { ...recipe, authorId: userId, ingredients: { create: rows } }, select: { id: true } })).id;
    const { count } = await tx.repasRecipe.updateMany({ where: { id, authorId: userId }, data: recipe });
    if (count === 0) return null;
    await tx.repasRecipeIngredient.deleteMany({ where: { recipeId: id } });
    await tx.repasRecipeIngredient.createMany({ data: rows.map((row) => ({ ...row, recipeId: id })) });
    return id;
  });
}

export async function deleteRecipe(id: string): Promise<boolean> {
  const { userId } = await requireSession();
  return (await db.repasRecipe.deleteMany({ where: { id, authorId: userId } })).count > 0;
}

export async function setRecipeShared(id: string, shared: boolean): Promise<boolean> {
  const { userId } = await requireSession();
  return (await db.repasRecipe.updateMany({ where: { id, authorId: userId }, data: { shared } })).count > 0;
}

/** Turns the public link on (a new secret each time) or off (the old address stops working). */
export async function setPublicLink(id: string, on: boolean): Promise<boolean> {
  const { userId } = await requireSession();
  const { count } = await db.repasRecipe.updateMany({
    where: { id, authorId: userId, publicToken: on ? null : { not: null } },
    data: { publicToken: on ? randomBytes(32).toString("base64url") : null },
  });
  // Nothing changed: already in that state, or not their recipe.
  return count > 0 || (await db.repasRecipe.count({ where: { id, authorId: userId } })) > 0;
}

export async function setFavorite(recipeId: string, favorite: boolean): Promise<boolean> {
  const scope = await requireSession();
  const { userId } = scope;
  if (!favorite) {
    await db.repasRecipeFavorite.deleteMany({ where: { userId, recipeId } });
    return true;
  }
  if ((await db.repasRecipe.count({ where: { id: recipeId, AND: visibleTo(scope) } })) === 0) return false;
  await db.repasRecipeFavorite.upsert({ where: { userId_recipeId: { userId, recipeId } }, create: { userId, recipeId }, update: {} });
  return true;
}

/** false when the recipe is not theirs. */
export async function saveRecipePhoto(recipeId: string, mimeType: string, data: Uint8Array<ArrayBuffer>): Promise<boolean> {
  const { userId } = await requireSession();
  if ((await db.repasRecipe.count({ where: { id: recipeId, authorId: userId } })) === 0) return false;
  await db.repasRecipePhoto.upsert({ where: { recipeId }, create: { recipeId, mimeType, data }, update: { mimeType, data } });
  return true;
}

export async function deleteRecipePhoto(recipeId: string): Promise<void> {
  const { userId } = await requireSession();
  await db.repasRecipePhoto.deleteMany({ where: { recipeId, recipe: { authorId: userId } } });
}

/**
 * The household's dish for a recipe (same name = same dish), linked to it. Its ingredients
 * and photo are copied only when the dish has none: what the household wrote is never replaced.
 * An ingredient the household already counts in another unit keeps it (quantity left unknown),
 * because the unit is common to all its dishes.
 */
export async function findOrCreateRecipeDish(recipeId: string): Promise<{ dishId: string; keptIngredients: boolean } | null> {
  const scope = await requireSession();
  const { householdId } = scope;
  return db.$transaction(async (tx) => {
    const recipe = await tx.repasRecipe.findFirst({
      where: { id: recipeId, AND: visibleTo(scope) },
      select: { id: true, title: true, servings: true, ingredients: { orderBy: { sortOrder: "asc" } }, photo: { select: photoSelect } },
    });
    if (!recipe) return null;
    const key = dishKey(recipe.title);
    const dish = await tx.repasDish.upsert({
      where: { householdId_key: { householdId, key } },
      create: { householdId, key, name: cleanDishName(recipe.title), recipeId },
      update: { archived: false, recipeId },
      select: { id: true, photo: { select: { dishId: true } }, _count: { select: { ingredients: true } } },
    });
    if (!dish.photo && recipe.photo) await tx.repasDishPhoto.create({ data: { dishId: dish.id, ...recipe.photo } });
    if (dish._count.ingredients > 0) return { dishId: dish.id, keptIngredients: true };

    const added = new Set<string>();
    for (const [sortOrder, item] of recipe.ingredients.entries()) {
      const itemKey = ingredientKey(item.name);
      const { amount, unit } = toDishAmount({ name: item.name, amount: item.amount?.toNumber() ?? null, unit: item.unit }, recipe.servings);
      const ingredient = await tx.repasIngredient.upsert({
        where: { householdId_key: { householdId, key: itemKey } },
        create: { householdId, key: itemKey, name: cleanDishName(item.name), unit, aisle: guessAisle(item.name) },
        update: {},
        select: { id: true, unit: true },
      });
      // "beurre" written twice in a recipe: one line in the dish, added up when both are known.
      const known = ingredient.unit === unit ? amount : null;
      if (added.has(ingredient.id)) {
        const where = { dishId_ingredientId: { dishId: dish.id, ingredientId: ingredient.id } };
        const first = await tx.repasDishIngredient.findUniqueOrThrow({ where, select: { amount: true } });
        await tx.repasDishIngredient.update({ where, data: { amount: first.amount === null || known === null ? null : first.amount + known } });
        continue;
      }
      added.add(ingredient.id);
      await tx.repasDishIngredient.create({ data: { dishId: dish.id, ingredientId: ingredient.id, amount: known, sortOrder } });
    }
    return { dishId: dish.id, keptIngredients: false };
  });
}

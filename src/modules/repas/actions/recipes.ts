"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/shared/auth/server";
import { upsertMeal } from "../data/meals";
import * as repository from "../data/recipes";
import { detectPhotoMime, MAX_PHOTO_BYTES } from "../domain/photo";
import { type SlotRefInput, slotRefSchema } from "../schemas/meal";
import { type RecipeInput, recipeInputSchema } from "../schemas/recipe";
import type { ActionResult } from "./meals";

const failure = (error: string) => ({ ok: false as const, error, fieldErrors: {} });
const NOT_YOURS = "Recette introuvable, ou créée par quelqu'un d'autre";
const idSchema = z.string().min(1).max(64);

function revalidateRepas(): void {
  revalidatePath("/repas", "layout");
  revalidatePath("/");
}

/** Creates (id = null) or updates a recipe; the photo is sent apart (uploadRecipePhoto). */
export async function saveRecipe(id: string | null, input: RecipeInput): Promise<{ ok: true; id: string } | Extract<ActionResult, { ok: false }>> {
  await requireSession();
  if (id !== null && !idSchema.safeParse(id).success) return failure(NOT_YOURS);
  const parsed = recipeInputSchema.safeParse(input);
  if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Recette invalide");
  const savedId = await repository.saveRecipe(id, parsed.data);
  if (savedId === null) return failure(NOT_YOURS);
  revalidateRepas();
  return { ok: true, id: savedId };
}

export async function deleteRecipe(id: string): Promise<ActionResult> {
  await requireSession();
  if (!idSchema.safeParse(id).success || !(await repository.deleteRecipe(id))) return failure(NOT_YOURS);
  revalidateRepas();
  return { ok: true };
}

export async function setRecipeShared(id: string, shared: boolean): Promise<ActionResult> {
  await requireSession();
  const parsed = z.object({ id: idSchema, shared: z.boolean() }).safeParse({ id, shared });
  if (!parsed.success || !(await repository.setRecipeShared(parsed.data.id, parsed.data.shared))) return failure(NOT_YOURS);
  revalidateRepas();
  return { ok: true };
}

export async function setPublicLink(id: string, on: boolean): Promise<ActionResult> {
  await requireSession();
  const parsed = z.object({ id: idSchema, on: z.boolean() }).safeParse({ id, on });
  if (!parsed.success || !(await repository.setPublicLink(parsed.data.id, parsed.data.on))) return failure(NOT_YOURS);
  revalidateRepas();
  return { ok: true };
}

export async function setFavorite(id: string, favorite: boolean): Promise<ActionResult> {
  await requireSession();
  const parsed = z.object({ id: idSchema, favorite: z.boolean() }).safeParse({ id, favorite });
  if (!parsed.success || !(await repository.setFavorite(parsed.data.id, parsed.data.favorite))) return failure("Recette introuvable");
  revalidateRepas();
  return { ok: true };
}

/** Form field "photo", already resized by the browser. */
export async function uploadRecipePhoto(recipeId: string, formData: FormData): Promise<ActionResult> {
  await requireSession();
  if (!idSchema.safeParse(recipeId).success) return failure(NOT_YOURS);
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) return failure("Aucune photo reçue");
  if (file.size > MAX_PHOTO_BYTES) return failure("Photo trop lourde (3 Mo maximum)");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = detectPhotoMime(bytes);
  if (!mime) return failure("Format non pris en charge (JPEG, PNG ou WebP)");
  if (!(await repository.saveRecipePhoto(recipeId, mime, bytes))) return failure(NOT_YOURS);
  revalidateRepas();
  return { ok: true };
}

export async function removeRecipePhoto(recipeId: string): Promise<ActionResult> {
  await requireSession();
  if (!idSchema.safeParse(recipeId).success) return failure(NOT_YOURS);
  await repository.deleteRecipePhoto(recipeId);
  revalidateRepas();
  return { ok: true };
}

/** « Mettre au menu »: the recipe becomes a dish of the household, cooked on that slot (replaces its meal). */
export async function planRecipe(recipeId: string, ref: SlotRefInput): Promise<{ ok: true; keptIngredients: boolean } | Extract<ActionResult, { ok: false }>> {
  await requireSession();
  const slot = slotRefSchema.safeParse(ref);
  if (!slot.success || !idSchema.safeParse(recipeId).success) return failure("Case introuvable");
  const dish = await repository.findOrCreateRecipeDish(recipeId);
  if (!dish) return failure("Recette introuvable");
  await upsertMeal(slot.data, { kind: "DISH", dishId: dish.dishId, sides: [], label: null, note: null, status: "VALIDATED" });
  revalidateRepas();
  return { ok: true, keptIngredients: dish.keptIngredients };
}

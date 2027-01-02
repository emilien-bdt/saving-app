"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/shared/auth/server";
import * as repository from "../data/categories";
import {
  checkCategoryArchive,
  checkCategoryDelete,
  checkCategorySave,
  checkCategoryUnarchive,
  moveCategory as computeMove,
} from "../domain/categories";
import { type CategoryInput, categoryInputSchema } from "../schemas/appearance";
import type { ActionResult } from "./transactions";

const idSchema = z.string().min(1).max(64);

/** The Accueil also shows the entry form (« + » Dépense). */
function revalidateFinances() {
  revalidatePath("/finances", "layout");
  revalidatePath("/");
}

const failure = (error: string, fieldErrors: Record<string, string> = {}): ActionResult => ({ ok: false, error, fieldErrors });

/** Creates (id = null, returned in the result) or updates a category / subcategory. */
export async function saveCategory(id: string | null, input: CategoryInput): Promise<ActionResult> {
  await requireSession();
  const categoryId = id === null ? null : idSchema.safeParse(id);
  if (categoryId && !categoryId.success) return failure("Catégorie introuvable");

  const parsed = categoryInputSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0] ?? "form")] ??= issue.message;
    return failure("Vérifie les champs en rouge", fieldErrors);
  }

  const categories = await repository.getCategoryStates();
  const issues = checkCategorySave({ id: categoryId?.data ?? null, ...parsed.data }, categories);
  if (issues.length > 0) {
    return failure(issues[0]?.message ?? "Catégorie invalide", Object.fromEntries(issues.map((issue) => [issue.field, issue.message])));
  }

  if (categoryId) {
    await repository.updateCategory(categoryId.data, parsed.data, categories);
    revalidateFinances();
    return { ok: true };
  }
  const createdId = await repository.createCategory(parsed.data, categories);
  revalidateFinances();
  return { ok: true, id: createdId };
}

export async function setCategoryArchived(id: string, archived: boolean): Promise<ActionResult> {
  await requireSession();
  const parsedId = idSchema.safeParse(id);
  const parsedArchived = z.boolean().safeParse(archived);
  if (!parsedId.success || !parsedArchived.success) return failure("Requête invalide");

  const categories = await repository.getCategoryStates();
  const issue = parsedArchived.data ? checkCategoryArchive(parsedId.data, categories) : checkCategoryUnarchive(parsedId.data, categories);
  if (issue) return failure(issue);
  await repository.setCategoryArchived(parsedId.data, parsedArchived.data);
  revalidateFinances();
  return { ok: true };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  await requireSession();
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return failure("Requête invalide");

  const issue = checkCategoryDelete(parsedId.data, await repository.getCategoryStates());
  if (issue) return failure(issue);
  await repository.deleteCategory(parsedId.data);
  revalidateFinances();
  return { ok: true };
}

export async function moveCategory(id: string, direction: number): Promise<ActionResult> {
  await requireSession();
  const parsedId = idSchema.safeParse(id);
  const parsedDirection = z.union([z.literal(-1), z.literal(1)]).safeParse(direction);
  if (!parsedId.success || !parsedDirection.success) return failure("Requête invalide");

  const updates = computeMove(parsedId.data, parsedDirection.data, await repository.getCategoryStates());
  if (updates === null) return failure("Cette catégorie n'existe plus");
  if (updates.length > 0) {
    await repository.setCategorySortOrders(updates);
    revalidateFinances();
  }
  return { ok: true };
}

"use server";

import { z } from "zod";
import { requireSession } from "@/shared/auth/server";
import * as repository from "../data/lists";
import { fieldErrorsOf, idSchema, type ListInput, listInputSchema } from "../schemas/task";
import { type ActionResult, failure } from "./result";
import { revalidateTodo } from "./revalidate";

/** id = null creates the list (its id is returned, to open it). */
export async function saveList(id: string | null, input: ListInput): Promise<ActionResult & { id?: string }> {
  await requireSession();
  if (id !== null && !idSchema.safeParse(id).success) return failure("Liste introuvable");
  const parsed = listInputSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = fieldErrorsOf(parsed.error);
    return failure(Object.values(fieldErrors)[0] ?? "Liste invalide", fieldErrors);
  }
  if (await repository.isListNameTaken(parsed.data.name, id)) {
    return failure("Une liste porte déjà ce nom", { name: "Une liste porte déjà ce nom" });
  }
  let savedId = id;
  if (id === null) savedId = await repository.createList(parsed.data);
  else if (!(await repository.updateList(id, parsed.data))) return failure("Cette liste n'existe plus");
  revalidateTodo();
  return { ok: true, id: savedId ?? undefined };
}

export async function deleteList(id: string): Promise<ActionResult> {
  await requireSession();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success || !(await repository.deleteList(parsed.data))) return failure("Cette liste n'existe plus");
  revalidateTodo();
  return { ok: true };
}

/** Lists as shown after a drag; `moved` = the dragged list and the folder it was dropped in. */
export async function saveListOrder(orderedIds: string[], moved: { id: string; groupId: string | null } | null): Promise<ActionResult> {
  await requireSession();
  const parsed = z
    .object({ orderedIds: z.array(idSchema).max(500), moved: z.object({ id: idSchema, groupId: idSchema.nullable() }).nullable() })
    .safeParse({ orderedIds, moved });
  if (!parsed.success || !(await repository.saveListOrder(parsed.data.orderedIds, parsed.data.moved))) return failure("Déplacement impossible");
  revalidateTodo();
  return { ok: true };
}

const groupName = z.string().trim().min(1, "Nom obligatoire").max(60, "60 caractères maximum");

export async function saveGroup(id: string | null, name: string): Promise<ActionResult & { id?: string }> {
  await requireSession();
  const parsed = z.object({ id: idSchema.nullable(), name: groupName }).safeParse({ id, name });
  if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Dossier invalide");
  const savedId = await repository.saveGroup(parsed.data.id, parsed.data.name);
  if (!savedId) return failure("Ce dossier n'existe plus");
  revalidateTodo();
  return { ok: true, id: savedId };
}

export async function deleteGroup(id: string): Promise<ActionResult> {
  await requireSession();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success || !(await repository.deleteGroup(parsed.data))) return failure("Ce dossier n'existe plus");
  revalidateTodo();
  return { ok: true };
}

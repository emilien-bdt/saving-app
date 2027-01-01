"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/shared/auth/server";
import * as repository from "../data/projects";
import { checkProjectName } from "../domain/projects";
import { type ProjectInput, projectInputSchema } from "../schemas/appearance";
import type { ActionResult } from "./transactions";

const idSchema = z.string().min(1).max(64);
const GONE = "Ce projet n'existe plus";

/** The Accueil also shows the entry form (« + » Dépense). */
function revalidateFinances() {
  revalidatePath("/finances", "layout");
  revalidatePath("/");
}

const failure = (error: string, fieldErrors: Record<string, string> = {}): ActionResult => ({ ok: false, error, fieldErrors });

/** Creates (id = null, returned in the result) or updates a project. */
export async function saveProject(id: string | null, input: ProjectInput): Promise<ActionResult> {
  await requireSession();
  const projectId = id === null ? null : idSchema.safeParse(id);
  if (projectId && !projectId.success) return failure(GONE);

  const parsed = projectInputSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0] ?? "form")] ??= issue.message;
    return failure("Vérifie les champs en rouge", fieldErrors);
  }
  const nameIssue = checkProjectName({ id: projectId?.data ?? null, name: parsed.data.name }, await repository.getProjectStates());
  if (nameIssue) return failure(nameIssue, { name: nameIssue });

  if (projectId) {
    if (!(await repository.updateProject(projectId.data, parsed.data))) return failure(GONE);
    revalidateFinances();
    return { ok: true };
  }
  const createdId = await repository.createProject(parsed.data);
  revalidateFinances();
  return { ok: true, id: createdId };
}

/** Archived = finished: no longer offered when entering an operation. */
export async function setProjectArchived(id: string, archived: boolean): Promise<ActionResult> {
  await requireSession();
  const parsedId = idSchema.safeParse(id);
  const parsedArchived = z.boolean().safeParse(archived);
  if (!parsedId.success || !parsedArchived.success) return failure("Requête invalide");
  if (!(await repository.setProjectArchived(parsedId.data, parsedArchived.data))) return failure(GONE);
  revalidateFinances();
  return { ok: true };
}

/** Its operations are kept, without project. */
export async function deleteProject(id: string): Promise<ActionResult> {
  await requireSession();
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success || !(await repository.deleteProject(parsedId.data))) return failure(GONE);
  revalidateFinances();
  return { ok: true };
}

"use server";

import { z } from "zod";
import { requireSession } from "@/shared/auth/server";
import * as repository from "../data/steps";
import { idSchema, titleSchema } from "../schemas/task";
import { type ActionResult, failure } from "./result";
import { revalidateTodo } from "./revalidate";

const gone = () => failure("Cette étape n'existe plus");

export async function addStep(taskId: string, title: string): Promise<ActionResult> {
  await requireSession();
  const parsed = z.object({ taskId: idSchema, title: titleSchema }).safeParse({ taskId, title });
  if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Étape invalide");
  if (!(await repository.addStep(parsed.data.taskId, parsed.data.title))) return failure("Cette tâche n'existe plus");
  revalidateTodo();
  return { ok: true };
}

export async function updateStep(id: string, data: { title?: string; done?: boolean }): Promise<ActionResult> {
  await requireSession();
  const parsed = z.object({ id: idSchema, title: titleSchema.optional(), done: z.boolean().optional() }).safeParse({ id, ...data });
  if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Étape invalide");
  const { id: stepId, ...changes } = parsed.data;
  if (!(await repository.updateStep(stepId, changes))) return gone();
  revalidateTodo();
  return { ok: true };
}

export async function deleteStep(id: string): Promise<ActionResult> {
  await requireSession();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success || !(await repository.deleteStep(parsed.data))) return gone();
  revalidateTodo();
  return { ok: true };
}

export async function promoteStep(id: string): Promise<ActionResult> {
  await requireSession();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success || !(await repository.promoteStep(parsed.data))) return gone();
  revalidateTodo();
  return { ok: true };
}

export async function reorderSteps(taskId: string, orderedIds: string[]): Promise<ActionResult> {
  await requireSession();
  const parsed = z.object({ taskId: idSchema, orderedIds: z.array(idSchema).max(200) }).safeParse({ taskId, orderedIds });
  if (!parsed.success || !(await repository.reorderSteps(parsed.data.taskId, parsed.data.orderedIds))) return failure("Cette tâche n'existe plus");
  revalidateTodo();
  return { ok: true };
}

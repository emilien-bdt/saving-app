"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { requireSession } from "@/shared/auth/server";
import { canAssign, listExists, setListSort } from "../data/lists";
import * as repository from "../data/tasks";
import { sortCookieName } from "../domain/view-route";
import { reorder } from "../domain/views";
import { fieldErrorsOf, idSchema, type NewTaskInput, newTaskSchema, sortSchema, type TaskPatchInput, taskPatchSchema } from "../schemas/task";
import { type ActionResult, failure } from "./result";
import { revalidateTodo } from "./revalidate";
import { viewSchema } from "./view";

const invalid = (error: z.ZodError) => {
  const fieldErrors = fieldErrorsOf(error);
  return failure(Object.values(fieldErrors)[0] ?? "Tâche invalide", fieldErrors);
};

export async function addTask(input: NewTaskInput): Promise<ActionResult & { id?: string }> {
  await requireSession();
  const parsed = newTaskSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const data = parsed.data;
  if (data.listId && !(await listExists(data.listId))) return failure("Cette liste n'existe plus");
  if (data.assigneeId && !(await canAssign(data.listId, data.assigneeId))) data.assigneeId = null;
  const id = await repository.createTask(data);
  revalidateTodo();
  return { ok: true, id };
}

/** Saves the fields of the detail panel that changed (each change is saved at once). */
export async function updateTask(id: string, input: TaskPatchInput): Promise<ActionResult> {
  await requireSession();
  if (!idSchema.safeParse(id).success) return failure("Tâche introuvable");
  const parsed = taskPatchSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const patch = parsed.data;
  if (patch.listId && !(await listExists(patch.listId))) return failure("Cette liste n'existe plus");
  if (patch.assigneeId || patch.listId !== undefined) {
    const detail = await repository.getTaskDetail(id);
    if (!detail) return failure("Cette tâche n'existe plus");
    const listId = patch.listId !== undefined ? patch.listId : detail.listId;
    const assigneeId = patch.assigneeId !== undefined ? patch.assigneeId : detail.assigneeId;
    if (assigneeId && !(await canAssign(listId, assigneeId))) {
      if (patch.assigneeId) return failure("Attribuer une tâche n'est possible que dans une liste partagée avec le foyer");
      patch.assigneeId = null;
    }
  }
  if (!(await repository.patchTask(id, patch))) return failure("Cette tâche n'existe plus");
  revalidateTodo();
  return { ok: true };
}

export async function setTaskDone(id: string, done: boolean): Promise<ActionResult> {
  await requireSession();
  const parsed = z.object({ id: idSchema, done: z.boolean() }).safeParse({ id, done });
  if (!parsed.success) return failure("Cette tâche n'existe plus");
  const result = await repository.setTaskCompleted(parsed.data.id, parsed.data.done);
  if (!result.found) return failure("Cette tâche n'existe plus");
  revalidateTodo();
  return { ok: true };
}

export async function deleteTask(id: string): Promise<ActionResult> {
  await requireSession();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success || !(await repository.deleteTask(parsed.data))) return failure("Cette tâche n'existe plus");
  revalidateTodo();
  return { ok: true };
}

export async function clearCompletedTasks(view: unknown): Promise<ActionResult> {
  await requireSession();
  const parsed = viewSchema.safeParse(view);
  if (!parsed.success) return failure("Liste invalide");
  await repository.deleteCompletedTasks(parsed.data);
  revalidateTodo();
  return { ok: true };
}

/** Drag and drop: `orderedIds` = the view's open tasks as shown, `movedId` dropped at `toIndex`. */
export async function moveTaskInView(view: unknown, orderedIds: string[], movedId: string, toIndex: number): Promise<ActionResult> {
  await requireSession();
  const parsed = z
    .object({ view: viewSchema, orderedIds: z.array(idSchema).max(1000), movedId: idSchema, toIndex: z.number().int().min(0) })
    .safeParse({ view, orderedIds, movedId, toIndex });
  if (!parsed.success) return failure("Déplacement impossible");
  const { view: target } = parsed.data;
  const changes = reorder(parsed.data.orderedIds, parsed.data.movedId, parsed.data.toIndex);
  await repository.saveOrder(changes, target.kind === "smart" && target.id === "my-day");
  // Dragging switches the view to the custom order, like the reference app.
  if (target.kind === "list") await setListSort(target.id, "MANUAL", false);
  else (await cookies()).delete(sortCookieName(target.id));
  revalidateTodo();
  return { ok: true };
}

/** Sort of a list (saved with it) or of a smart list (cookie, a year). */
export async function setViewSort(view: unknown, sort: unknown): Promise<ActionResult> {
  await requireSession();
  const parsed = z.object({ view: viewSchema, sort: sortSchema }).safeParse({ view, sort });
  if (!parsed.success) return failure("Tri invalide");
  const { view: target, sort: value } = parsed.data;
  if (target.kind === "list") {
    if (!(await setListSort(target.id, value.mode, value.reversed))) return failure("Cette liste n'existe plus");
  } else {
    const store = await cookies();
    if (value.mode === "MANUAL") store.delete(sortCookieName(target.id));
    else store.set(sortCookieName(target.id), `${value.mode}${value.reversed ? ":desc" : ""}`, { maxAge: 31_536_000, sameSite: "lax", httpOnly: true, path: "/" });
  }
  revalidateTodo();
  return { ok: true };
}

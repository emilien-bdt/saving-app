import { db } from "@/shared/lib/db";
import { todoScope } from "./scope";

/** The step, if its task is visible to the signed-in person. */
async function visibleStep(id: string) {
  const scope = await todoScope();
  return db.todoStep.findFirst({ where: { id, task: scope.tasks }, select: { id: true, taskId: true, title: true } });
}

export async function addStep(taskId: string, title: string): Promise<boolean> {
  const scope = await todoScope();
  const task = await db.todoTask.findFirst({ where: { AND: [scope.tasks, { id: taskId }] }, select: { id: true } });
  if (!task) return false;
  const last = await db.todoStep.aggregate({ where: { taskId }, _max: { sortOrder: true } });
  await db.todoStep.create({ data: { taskId, title, sortOrder: (last._max.sortOrder ?? -1) + 1 } });
  return true;
}

export async function updateStep(id: string, data: { title?: string; done?: boolean }): Promise<boolean> {
  if (!(await visibleStep(id))) return false;
  await db.todoStep.update({
    where: { id },
    data: { ...(data.title !== undefined ? { title: data.title } : {}), ...(data.done !== undefined ? { completedAt: data.done ? new Date() : null } : {}) },
  });
  return true;
}

export async function deleteStep(id: string): Promise<boolean> {
  if (!(await visibleStep(id))) return false;
  await db.todoStep.delete({ where: { id } });
  return true;
}

/** "Promouvoir en tâche": the step becomes a task of the same list (on top), and leaves its task. */
export async function promoteStep(id: string): Promise<string | null> {
  const scope = await todoScope();
  const step = await db.todoStep.findFirst({ where: { id, task: scope.tasks }, include: { task: { select: { listId: true } } } });
  if (!step) return null;
  return db.$transaction(async (tx) => {
    const first = await tx.todoTask.aggregate({ where: { AND: [scope.tasks, { listId: step.task.listId }] }, _min: { sortOrder: true } });
    const task = await tx.todoTask.create({
      data: { userId: scope.userId, title: step.title, listId: step.task.listId, sortOrder: (first._min.sortOrder ?? 1) - 1, completedAt: step.completedAt },
    });
    await tx.todoStep.delete({ where: { id } });
    return task.id;
  });
}

/** New order of a task's steps (ids as shown). */
export async function reorderSteps(taskId: string, orderedIds: readonly string[]): Promise<boolean> {
  const scope = await todoScope();
  const task = await db.todoTask.findFirst({ where: { AND: [scope.tasks, { id: taskId }] }, select: { id: true } });
  if (!task) return false;
  await db.$transaction(orderedIds.map((id, sortOrder) => db.todoStep.updateMany({ where: { id, taskId }, data: { sortOrder } })));
  return true;
}

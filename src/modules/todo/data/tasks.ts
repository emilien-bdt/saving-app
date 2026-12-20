import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/shared/lib/db";
import { todayIso } from "@/shared/lib/today";
import { nextOccurrenceIso, type RepeatRule, shiftReminderIso } from "../domain/repeat";
import type { TodoView } from "../domain/view-route";
import type { ParsedNewTask, ParsedTaskPatch } from "../schemas/task";
import type { TaskDetail, TaskItem } from "../view-models";
import { todoScope } from "./scope";

const isoDate = (date: Date) => date.toISOString().slice(0, 10);
const dateOf = (iso: string) => new Date(`${iso}T00:00:00Z`);

const include = (userId: string) =>
  ({
    myDay: { where: { userId }, select: { day: true, sortOrder: true } },
    steps: { select: { completedAt: true } },
  }) satisfies Prisma.TodoTaskInclude;

type TaskRow = Prisma.TodoTaskGetPayload<{ include: ReturnType<typeof include> }>;

function repeatOf(row: Pick<TaskRow, "repeatUnit" | "repeatInterval" | "repeatWeekdays">): RepeatRule | null {
  return row.repeatUnit ? { unit: row.repeatUnit, interval: row.repeatInterval, weekdays: row.repeatWeekdays } : null;
}

function toItem(row: TaskRow, myDayContext = false): TaskItem {
  const myDay = row.myDay[0];
  return {
    id: row.id,
    title: row.title,
    note: row.note,
    dueIso: row.dueDate ? isoDate(row.dueDate) : null,
    priority: row.priority,
    listId: row.listId,
    completedAtIso: row.completedAt ? row.completedAt.toISOString() : null,
    createdAtIso: row.createdAt.toISOString(),
    myDayIso: myDay ? isoDate(myDay.day) : null,
    reminderAtIso: row.reminderAt ? row.reminderAt.toISOString() : null,
    repeat: repeatOf(row),
    assigneeId: row.assigneeId,
    // Inside "Ma journée" the manual order is the day's own.
    sortOrder: myDayContext && myDay ? myDay.sortOrder : row.sortOrder,
    stepCount: row.steps.length,
    stepDoneCount: row.steps.filter((step) => step.completedAt !== null).length,
  };
}

/** Prisma filter of a view (open / done is added by the caller). */
function viewWhere(view: TodoView, userId: string, today: string): Prisma.TodoTaskWhereInput {
  if (view.kind === "list") return { listId: view.id };
  switch (view.id) {
    case "my-day":
      return { myDay: { some: { userId, day: dateOf(today) } } };
    case "important":
      return { priority: "HIGH" };
    case "planned":
      return { OR: [{ dueDate: { not: null } }, { reminderAt: { not: null } }] };
    case "assigned":
      return { assigneeId: userId };
    case "inbox":
      return { listId: null };
    case "all":
    case "completed":
      return {};
  }
}

/** Every open task the person sees (a to-do list stays small): counts, suggestions, home widget. */
export async function getOpenTasks(): Promise<TaskItem[]> {
  const scope = await todoScope();
  const rows = await db.todoTask.findMany({ where: { AND: [scope.tasks, { completedAt: null }] }, include: include(scope.userId) });
  return rows.map((row) => toItem(row));
}

/** Open tasks of a view + its most recently ticked ones ("Terminées" shows only done tasks). */
export async function getViewTasks(view: TodoView, completedLimit = 50): Promise<{ open: TaskItem[]; completed: TaskItem[]; completedTotal: number }> {
  const scope = await todoScope();
  const where = viewWhere(view, scope.userId, todayIso());
  const myDayContext = view.kind === "smart" && view.id === "my-day";
  const doneWhere = { AND: [scope.tasks, where, { completedAt: { not: null } }] };
  const [open, completed, completedTotal] = await Promise.all([
    view.kind === "smart" && view.id === "completed"
      ? Promise.resolve([])
      : db.todoTask.findMany({ where: { AND: [scope.tasks, where, { completedAt: null }] }, include: include(scope.userId) }),
    db.todoTask.findMany({ where: doneWhere, include: include(scope.userId), orderBy: { completedAt: "desc" }, take: completedLimit }),
    db.todoTask.count({ where: doneWhere }),
  ]);
  return { open: open.map((row) => toItem(row, myDayContext)), completed: completed.map((row) => toItem(row, myDayContext)), completedTotal };
}

/** Title or note containing the query (case- and accent-insensitive enough for French: ILIKE). */
export async function searchTasks(query: string, limit = 100): Promise<TaskItem[]> {
  const scope = await todoScope();
  const contains = { contains: query, mode: "insensitive" as const };
  const rows = await db.todoTask.findMany({
    where: { AND: [scope.tasks, { OR: [{ title: contains }, { note: contains }, { steps: { some: { title: contains } } }] }] },
    include: include(scope.userId),
    orderBy: [{ completedAt: { sort: "desc", nulls: "first" } }, { createdAt: "desc" }],
    take: limit,
  });
  return rows.map((row) => toItem(row));
}

export async function getTaskDetail(id: string): Promise<TaskDetail | null> {
  const scope = await todoScope();
  const row = await db.todoTask.findFirst({
    where: { AND: [scope.tasks, { id }] },
    include: {
      ...include(scope.userId),
      steps: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true, title: true, completedAt: true } },
      user: { select: { name: true } },
    },
  });
  if (!row) return null;
  return {
    ...toItem(row),
    steps: row.steps.map((step) => ({ id: step.id, title: step.title, done: step.completedAt !== null })),
    createdByName: row.userId === scope.userId ? null : row.user.name,
  };
}

async function findTask(id: string) {
  const scope = await todoScope();
  const task = await db.todoTask.findFirst({ where: { AND: [scope.tasks, { id }] } });
  return { scope, task };
}

/** New tasks go on top of their list (and of "Ma journée"). */
export async function createTask(data: ParsedNewTask): Promise<string> {
  const scope = await todoScope();
  return db.$transaction(async (tx) => {
    const first = await tx.todoTask.aggregate({ where: { AND: [scope.tasks, { listId: data.listId }] }, _min: { sortOrder: true } });
    const task = await tx.todoTask.create({
      data: {
        userId: scope.userId,
        title: data.title,
        listId: data.listId,
        dueDate: data.dueDate,
        priority: data.important ? "HIGH" : "NORMAL",
        reminderAt: data.reminderAt ? new Date(data.reminderAt) : null,
        repeatUnit: data.repeat?.unit ?? null,
        repeatInterval: data.repeat?.interval ?? 1,
        repeatWeekdays: data.repeat?.weekdays ?? [],
        assigneeId: data.assigneeId,
        sortOrder: (first._min.sortOrder ?? 1) - 1,
      },
    });
    if (data.myDay) await addToMyDay(tx, task.id, scope.userId);
    return task.id;
  });
}

async function addToMyDay(tx: Prisma.TransactionClient, taskId: string, userId: string) {
  const day = dateOf(todayIso());
  const first = await tx.todoMyDay.aggregate({ where: { userId, day }, _min: { sortOrder: true } });
  const sortOrder = (first._min.sortOrder ?? 1) - 1;
  await tx.todoMyDay.upsert({ where: { taskId_userId: { taskId, userId } }, create: { taskId, userId, day, sortOrder }, update: { day, sortOrder } });
}

/** Saves one or more fields of the detail panel. false when the task no longer exists. */
export async function patchTask(id: string, patch: ParsedTaskPatch): Promise<boolean> {
  const { scope, task } = await findTask(id);
  if (!task) return false;
  const data: Prisma.TodoTaskUncheckedUpdateInput = {};
  if (patch.title !== undefined) data.title = patch.title;
  if (patch.note !== undefined) data.note = patch.note;
  if (patch.important !== undefined) data.priority = patch.important ? "HIGH" : "NORMAL";
  if (patch.listId !== undefined) data.listId = patch.listId;
  if (patch.assigneeId !== undefined) data.assigneeId = patch.assigneeId;
  if (patch.reminderAt !== undefined) {
    data.reminderAt = patch.reminderAt ? new Date(patch.reminderAt) : null;
    data.reminderSentAt = null;
  }
  if (patch.repeat !== undefined) {
    data.repeatUnit = patch.repeat?.unit ?? null;
    data.repeatInterval = patch.repeat?.interval ?? 1;
    data.repeatWeekdays = patch.repeat?.weekdays ?? [];
    // A repeating task needs a starting day: today, like the reference app.
    if (patch.repeat && !task.dueDate && patch.dueDate === undefined) data.dueDate = dateOf(todayIso());
  }
  if (patch.dueDate !== undefined) data.dueDate = patch.dueDate;
  if (patch.listId !== undefined && patch.listId !== task.listId) {
    // Moved to another list: on top of it; an assignee only makes sense in a shared list.
    const first = await db.todoTask.aggregate({ where: { AND: [scope.tasks, { listId: patch.listId }] }, _min: { sortOrder: true } });
    data.sortOrder = (first._min.sortOrder ?? 1) - 1;
  }
  await db.$transaction(async (tx) => {
    await tx.todoTask.update({ where: { id }, data });
    if (patch.myDay === true) await addToMyDay(tx, id, scope.userId);
    if (patch.myDay === false) await tx.todoMyDay.deleteMany({ where: { taskId: id, userId: scope.userId } });
  });
  return true;
}

/**
 * Ticks / unticks. Ticking a repeating task (not already done) creates its next occurrence:
 * same title, note, list, importance, repeat and assignee, next due date, reminder moved
 * by as many days, steps copied unticked. Returns the new task's id, if any.
 */
export async function setTaskCompleted(id: string, done: boolean): Promise<{ found: boolean; nextId: string | null }> {
  const { task } = await findTask(id);
  if (!task) return { found: false, nextId: null };
  if (!done || task.completedAt !== null || !task.repeatUnit) {
    await db.todoTask.update({ where: { id }, data: { completedAt: done ? (task.completedAt ?? new Date()) : null } });
    return { found: true, nextId: null };
  }
  const rule = repeatOf(task);
  const today = todayIso();
  const fromDue = task.dueDate ? isoDate(task.dueDate) : today;
  const nextDue = rule ? nextOccurrenceIso(rule, task.dueDate ? fromDue : null, today) : today;
  return db.$transaction(async (tx) => {
    // Guard against a double tap: only the call that ticks it creates the copy.
    const { count } = await tx.todoTask.updateMany({ where: { id, completedAt: null }, data: { completedAt: new Date() } });
    if (count === 0) return { found: true, nextId: null };
    const steps = await tx.todoStep.findMany({ where: { taskId: id }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
    const next = await tx.todoTask.create({
      data: {
        userId: task.userId,
        title: task.title,
        note: task.note,
        listId: task.listId,
        priority: task.priority,
        dueDate: dateOf(nextDue),
        reminderAt: task.reminderAt ? new Date(shiftReminderIso(task.reminderAt.toISOString(), fromDue, nextDue)) : null,
        repeatUnit: task.repeatUnit,
        repeatInterval: task.repeatInterval,
        repeatWeekdays: task.repeatWeekdays,
        assigneeId: task.assigneeId,
        sortOrder: task.sortOrder,
        steps: { create: steps.map((step, sortOrder) => ({ title: step.title, sortOrder })) },
      },
    });
    return { found: true, nextId: next.id };
  });
}

export async function deleteTask(id: string): Promise<boolean> {
  const scope = await todoScope();
  const { count } = await db.todoTask.deleteMany({ where: { AND: [scope.tasks, { id }] } });
  return count > 0;
}

/** Removes every ticked task of a view. Returns how many. */
export async function deleteCompletedTasks(view: TodoView): Promise<number> {
  const scope = await todoScope();
  const { count } = await db.todoTask.deleteMany({ where: { AND: [scope.tasks, viewWhere(view, scope.userId, todayIso()), { completedAt: { not: null } }] } });
  return count;
}

/** Saves a manual order: sortOrder of the tasks (or of the person's "Ma journée"). */
export async function saveOrder(changes: readonly { id: string; sortOrder: number }[], myDay: boolean): Promise<void> {
  const scope = await todoScope();
  const ids = changes.map((change) => change.id);
  const visible = await db.todoTask.findMany({ where: { AND: [scope.tasks, { id: { in: ids } }] }, select: { id: true } });
  const allowed = new Set(visible.map((task) => task.id));
  await db.$transaction(
    changes
      .filter((change) => allowed.has(change.id))
      .map((change) =>
        myDay
          ? db.todoMyDay.updateMany({ where: { taskId: change.id, userId: scope.userId }, data: { sortOrder: change.sortOrder } })
          : db.todoTask.update({ where: { id: change.id }, data: { sortOrder: change.sortOrder } }),
      ),
  );
}

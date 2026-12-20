/**
 * Smart lists (Ma journée, Important, Planifié, Attribuées à moi, Tâches, Toutes, Terminées),
 * "Ma journée" suggestions and list sorting. Pure logic, dates as "AAAA-MM-JJ".
 */
import { daysBetween, groupOf, type TaskGroup, type TaskGroupId, TASK_GROUP_LABELS, type TodoPriority } from "./tasks";

export type ViewTask = {
  id: string;
  title: string;
  dueIso: string | null;
  priority: TodoPriority;
  createdAtIso: string;
  completedAtIso: string | null;
  /** Day it was added to "Ma journée" (only counts on that day). */
  myDayIso: string | null;
  /** Reminder, ISO date-time. */
  reminderAtIso: string | null;
  listId: string | null;
  assigneeId: string | null;
  sortOrder: number;
};

export type SmartListId = "my-day" | "important" | "planned" | "assigned" | "inbox" | "all" | "completed";

export const SMART_LISTS: readonly { id: SmartListId; label: string }[] = [
  { id: "my-day", label: "Ma journée" },
  { id: "important", label: "Important" },
  { id: "planned", label: "Planifié" },
  { id: "assigned", label: "Attribuées à moi" },
  { id: "all", label: "Toutes" },
  { id: "completed", label: "Terminées" },
  { id: "inbox", label: "Tâches" },
];

export const isSmartListId = (value: string): value is SmartListId => SMART_LISTS.some((list) => list.id === value);

/** Whether an open or done task belongs to a smart list (open/done is decided by the caller, except "completed"). */
export function inSmartList(task: ViewTask, list: SmartListId, ctx: { todayIso: string; userId: string }): boolean {
  switch (list) {
    case "my-day":
      return task.myDayIso === ctx.todayIso;
    case "important":
      return task.priority === "HIGH";
    case "planned":
      return task.dueIso !== null || task.reminderAtIso !== null;
    case "assigned":
      return task.assigneeId === ctx.userId;
    case "inbox":
      return task.listId === null;
    case "all":
      return true;
    case "completed":
      return task.completedAtIso !== null;
  }
}

/** Defaults a new task takes when added from a smart list. */
export function newTaskDefaults(list: SmartListId, ctx: { todayIso: string; userId: string }) {
  return {
    myDayIso: list === "my-day" ? ctx.todayIso : null,
    priority: (list === "important" ? "HIGH" : "NORMAL") as TodoPriority,
    dueIso: list === "planned" ? ctx.todayIso : null,
    assigneeId: list === "assigned" ? ctx.userId : null,
  };
}

/** Day a task shows under in "Planifié": its due date, else its reminder's day (Paris time). */
export function plannedDayIso(task: ViewTask): string | null {
  if (task.dueIso) return task.dueIso;
  if (!task.reminderAtIso) return null;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(task.reminderAtIso));
}

const PLANNED_ORDER: readonly TaskGroupId[] = ["overdue", "today", "tomorrow", "week", "later"];

/** "Planifié": En retard, Aujourd'hui, Demain, Cette semaine, Plus tard; earliest first inside a group. */
export function groupPlanned<T extends ViewTask>(tasks: readonly T[], todayIso: string): TaskGroup<T>[] {
  const byGroup = new Map<TaskGroupId, T[]>();
  for (const task of tasks) {
    const day = plannedDayIso(task);
    if (!day) continue;
    const id = groupOf(day, todayIso);
    byGroup.set(id, [...(byGroup.get(id) ?? []), task]);
  }
  return PLANNED_ORDER.flatMap((id) => {
    const list = byGroup.get(id);
    if (!list) return [];
    const sorted = [...list].sort((a, b) => {
      const dayA = plannedDayIso(a) ?? "";
      const dayB = plannedDayIso(b) ?? "";
      return dayA !== dayB ? (dayA < dayB ? -1 : 1) : compareManual(a, b);
    });
    return [{ id, label: TASK_GROUP_LABELS[id], tasks: sorted }];
  });
}

export type SuggestionGroupId = "yesterday" | "due" | "upcoming" | "recent";

export const SUGGESTION_LABELS: Record<SuggestionGroupId, string> = {
  yesterday: "Restées d'un jour précédent",
  due: "En retard ou pour aujourd'hui",
  upcoming: "Dans les prochains jours",
  recent: "Ajoutées récemment",
};

/**
 * "Ma journée" suggestions among open tasks not already in today's list (each task once, first match wins):
 * left over from an earlier "Ma journée", overdue or due today, due within 3 days, created in the last 2 days.
 */
export function suggestMyDay<T extends ViewTask>(
  openTasks: readonly T[],
  todayIso: string,
  limitPerGroup = 8,
): { id: SuggestionGroupId; label: string; tasks: T[] }[] {
  const groups: Record<SuggestionGroupId, T[]> = { yesterday: [], due: [], upcoming: [], recent: [] };
  for (const task of openTasks) {
    if (task.completedAtIso !== null || task.myDayIso === todayIso) continue;
    const due = task.dueIso === null ? null : daysBetween(todayIso, task.dueIso);
    if (task.myDayIso !== null && task.myDayIso < todayIso) groups.yesterday.push(task);
    else if (due !== null && due <= 0) groups.due.push(task);
    else if (due !== null && due <= 3) groups.upcoming.push(task);
    else if (daysBetween(task.createdAtIso.slice(0, 10), todayIso) <= 2) groups.recent.push(task);
  }
  const byDue = (a: T, b: T) => ((a.dueIso ?? "") < (b.dueIso ?? "") ? -1 : (a.dueIso ?? "") > (b.dueIso ?? "") ? 1 : compareManual(a, b));
  groups.yesterday.sort((a, b) => ((a.myDayIso ?? "") > (b.myDayIso ?? "") ? -1 : (a.myDayIso ?? "") < (b.myDayIso ?? "") ? 1 : compareManual(a, b)));
  groups.due.sort(byDue);
  groups.upcoming.sort(byDue);
  groups.recent.sort((a, b) => (a.createdAtIso > b.createdAtIso ? -1 : a.createdAtIso < b.createdAtIso ? 1 : 0));
  return (Object.keys(groups) as SuggestionGroupId[]).flatMap((id) =>
    groups[id].length > 0 ? [{ id, label: SUGGESTION_LABELS[id], tasks: groups[id].slice(0, limitPerGroup) }] : [],
  );
}

export type SortMode = "MANUAL" | "IMPORTANCE" | "DUE_DATE" | "ALPHABETICAL" | "CREATED";

export const SORT_LABELS: Record<SortMode, string> = {
  MANUAL: "Ordre personnalisé",
  IMPORTANCE: "Importance",
  DUE_DATE: "Date d'échéance",
  ALPHABETICAL: "Ordre alphabétique",
  CREATED: "Date de création",
};

/** Manual order: smaller sortOrder first, then newest (new tasks go on top). */
export function compareManual(a: ViewTask, b: ViewTask): number {
  if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
  if (a.createdAtIso !== b.createdAtIso) return a.createdAtIso > b.createdAtIso ? -1 : 1;
  return a.id.localeCompare(b.id);
}

const collator = new Intl.Collator("fr", { sensitivity: "base", numeric: true });

function compareBy(mode: SortMode, a: ViewTask, b: ViewTask): number {
  switch (mode) {
    case "MANUAL":
      return 0;
    case "IMPORTANCE":
      return a.priority === b.priority ? 0 : a.priority === "HIGH" ? -1 : 1;
    case "DUE_DATE":
      if (a.dueIso === b.dueIso) return 0;
      if (a.dueIso === null) return 1;
      if (b.dueIso === null) return -1;
      return a.dueIso < b.dueIso ? -1 : 1;
    case "ALPHABETICAL":
      return collator.compare(a.title, b.title);
    case "CREATED":
      return a.createdAtIso === b.createdAtIso ? 0 : a.createdAtIso > b.createdAtIso ? -1 : 1;
  }
}

/**
 * Sorted copy. Reversed flips the chosen criterion only (tasks without a due date stay last),
 * ties keep the manual order.
 */
export function sortTasks<T extends ViewTask>(tasks: readonly T[], mode: SortMode, reversed = false): T[] {
  return [...tasks].sort((a, b) => {
    if (mode === "DUE_DATE" && (a.dueIso === null) !== (b.dueIso === null)) return a.dueIso === null ? 1 : -1;
    const primary = compareBy(mode, a, b);
    if (primary !== 0) return reversed ? -primary : primary;
    return compareManual(a, b);
  });
}

/**
 * New sortOrder values after dragging `movedId` to `toIndex` of `orderedIds` (the list as shown).
 * Returns only the tasks whose sortOrder changes.
 */
export function reorder(orderedIds: readonly string[], movedId: string, toIndex: number): { id: string; sortOrder: number }[] {
  const ids = orderedIds.filter((id) => id !== movedId);
  if (ids.length === orderedIds.length) return [];
  const index = Math.max(0, Math.min(ids.length, Math.floor(toIndex)));
  ids.splice(index, 0, movedId);
  return ids.flatMap((id, sortOrder) => (orderedIds.indexOf(id) === sortOrder && id !== movedId ? [] : [{ id, sortOrder }]));
}

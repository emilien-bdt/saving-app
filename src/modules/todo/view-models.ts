import type { RepeatRule } from "./domain/repeat";
import type { SortMode } from "./domain/views";
import type { TodoPriority } from "./domain/tasks";

/** Task as the pages and client components see it (plain, serializable). */
export type TaskItem = {
  id: string;
  title: string;
  note: string | null;
  dueIso: string | null;
  priority: TodoPriority;
  listId: string | null;
  completedAtIso: string | null;
  createdAtIso: string;
  myDayIso: string | null;
  reminderAtIso: string | null;
  repeat: RepeatRule | null;
  assigneeId: string | null;
  sortOrder: number;
  stepCount: number;
  stepDoneCount: number;
};

export type StepItem = { id: string; title: string; done: boolean };

/** Task opened in the detail panel. */
export type TaskDetail = TaskItem & { steps: StepItem[]; createdByName: string | null };

export type ListItem = {
  id: string;
  name: string;
  color: string;
  emoji: string | null;
  openCount: number;
  /** Shared with the household. */
  shared: boolean;
  /** Created by the signed-in person (only they can change the sharing). */
  mine: boolean;
  /** Folder (only the signed-in person's own folders). */
  groupId: string | null;
  sortMode: SortMode;
  sortReversed: boolean;
};

export type GroupItem = { id: string; name: string };

/** Household member a task of a shared list can be assigned to. */
export type MemberItem = { id: string; name: string };

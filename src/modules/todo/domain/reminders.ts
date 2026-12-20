/** Who gets a reminder, and what it says. Pure. */

export type DueReminder = {
  taskId: string;
  title: string;
  creatorId: string;
  assigneeId: string | null;
  listName: string | null;
  dueIso: string | null;
};

/** Older reminders are not sent any more (e.g. the server was off): marked as sent silently. */
export const REMINDER_MAX_DELAY_MS = 6 * 3_600_000;

/** The task's creator, and the member it is assigned to. */
export function reminderRecipients(reminder: Pick<DueReminder, "creatorId" | "assigneeId">): string[] {
  return [...new Set([reminder.creatorId, ...(reminder.assigneeId ? [reminder.assigneeId] : [])])];
}

export function reminderMessage(reminder: DueReminder, todayIso: string): { title: string; body: string; url: string; tag: string } {
  const due = reminder.dueIso === null ? null : reminder.dueIso === todayIso ? "pour aujourd'hui" : reminder.dueIso < todayIso ? "en retard" : `échéance le ${reminder.dueIso.slice(8, 10)}/${reminder.dueIso.slice(5, 7)}`;
  const body = ["Rappel", reminder.listName ? `· ${reminder.listName}` : null, due ? `· ${due}` : null].filter(Boolean).join(" ");
  return { title: reminder.title, body, url: `/todo/toutes?tache=${reminder.taskId}`, tag: `todo-${reminder.taskId}` };
}

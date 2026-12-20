/**
 * Sends due reminders as notifications (run every minute by src/instrumentation.ts).
 * Runs outside any request: no session, reads the tables directly.
 */
import { db } from "@/shared/lib/db";
import { todayIso } from "@/shared/lib/today";
import { sendPush, vapidFromEnv } from "@/shared/push/web-push";
import { REMINDER_MAX_DELAY_MS, reminderMessage, reminderRecipients } from "./domain/reminders";

export async function sendDueReminders(now = new Date()): Promise<number> {
  const vapid = vapidFromEnv();
  if (!vapid) return 0;
  const due = await db.todoTask.findMany({
    where: { reminderAt: { lte: now }, reminderSentAt: null, completedAt: null },
    select: { id: true, title: true, userId: true, assigneeId: true, dueDate: true, reminderAt: true, list: { select: { name: true } } },
    take: 100,
  });
  let sent = 0;
  for (const task of due) {
    // Claim it first: a second server (or run) never sends it twice.
    const { count } = await db.todoTask.updateMany({ where: { id: task.id, reminderSentAt: null }, data: { reminderSentAt: now } });
    if (count === 0 || !task.reminderAt || now.getTime() - task.reminderAt.getTime() > REMINDER_MAX_DELAY_MS) continue;
    const reminder = {
      taskId: task.id,
      title: task.title,
      creatorId: task.userId,
      assigneeId: task.assigneeId,
      listName: task.list?.name ?? null,
      dueIso: task.dueDate ? task.dueDate.toISOString().slice(0, 10) : null,
    };
    const subscriptions = await db.todoPushSubscription.findMany({ where: { userId: { in: reminderRecipients(reminder) }, user: { active: true } } });
    const message = reminderMessage(reminder, todayIso(now));
    for (const subscription of subscriptions) {
      const result = await sendPush(subscription, message, vapid);
      if (result === "gone") await db.todoPushSubscription.deleteMany({ where: { id: subscription.id } });
      if (result === "sent") sent += 1;
    }
  }
  return sent;
}

/** Test notification to the signed-in person's devices. */
export async function sendTestNotification(userId: string): Promise<number> {
  const vapid = vapidFromEnv();
  if (!vapid) return 0;
  const subscriptions = await db.todoPushSubscription.findMany({ where: { userId } });
  let sent = 0;
  for (const subscription of subscriptions) {
    const result = await sendPush(subscription, { title: "Save", body: "Les rappels arriveront ainsi sur cet appareil.", url: "/todo", tag: "todo-test" }, vapid);
    if (result === "gone") await db.todoPushSubscription.deleteMany({ where: { id: subscription.id } });
    if (result === "sent") sent += 1;
  }
  return sent;
}

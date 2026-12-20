import { db } from "@/shared/lib/db";
import { requireSession } from "@/shared/auth/server";

/** Saves this device for the signed-in person (a device that changes hands follows its new owner). */
export async function saveSubscription(subscription: { endpoint: string; p256dh: string; auth: string }): Promise<void> {
  const { userId } = await requireSession();
  await db.todoPushSubscription.upsert({
    where: { endpoint: subscription.endpoint },
    create: { ...subscription, userId },
    update: { p256dh: subscription.p256dh, auth: subscription.auth, userId },
  });
}

export async function deleteSubscription(endpoint: string): Promise<void> {
  const { userId } = await requireSession();
  await db.todoPushSubscription.deleteMany({ where: { endpoint, userId } });
}

export async function hasSubscription(endpoint: string): Promise<boolean> {
  const { userId } = await requireSession();
  return (await db.todoPushSubscription.count({ where: { endpoint, userId } })) > 0;
}

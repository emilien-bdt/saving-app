"use server";

import { z } from "zod";
import { requireSession } from "@/shared/auth/server";
import * as repository from "../data/push";
import { sendTestNotification } from "../reminders";
import { type ActionResult, failure } from "./result";

const subscriptionSchema = z.object({
  endpoint: z.url().startsWith("https://").max(1000),
  p256dh: z.string().regex(/^[A-Za-z0-9_-]{80,100}$/),
  auth: z.string().regex(/^[A-Za-z0-9_-]{16,32}$/),
});

/** This device will receive the reminders (and a test notification at once). */
export async function subscribeToReminders(input: unknown): Promise<ActionResult> {
  const { userId } = await requireSession();
  const parsed = subscriptionSchema.safeParse(input);
  if (!parsed.success) return failure("Abonnement invalide");
  await repository.saveSubscription(parsed.data);
  await sendTestNotification(userId);
  return { ok: true };
}

export async function unsubscribeFromReminders(endpoint: string): Promise<ActionResult> {
  await requireSession();
  const parsed = z.string().max(1000).safeParse(endpoint);
  if (!parsed.success) return failure("Abonnement invalide");
  await repository.deleteSubscription(parsed.data);
  return { ok: true };
}

/** Whether this device is still registered for the signed-in person. */
export async function isSubscribed(endpoint: string): Promise<boolean> {
  await requireSession();
  const parsed = z.string().max(1000).safeParse(endpoint);
  return parsed.success ? repository.hasSubscription(parsed.data) : false;
}

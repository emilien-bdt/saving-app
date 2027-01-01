"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/shared/auth/server";
import { todayIso } from "@/shared/lib/today";
import * as repository from "../data/share";
import { type RepaymentInput, repaymentInputSchema, type ShareChoice, shareChoiceSchema, type ShareInput, shareInputSchema } from "../schemas/share";
import type { ActionResult } from "./transactions";

const revalidateShare = () => revalidatePath("/finances/analyse", "layout");
const failure = (error: string, fieldErrors: Record<string, string> = {}): ActionResult => ({ ok: false, error, fieldErrors });

function invalid(error: z.ZodError): ActionResult {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) fieldErrors[String(issue.path[0] ?? "form")] ??= issue.message;
  return failure("Vérifie les champs en rouge", fieldErrors);
}

/** Creates the share or changes its name and start date. */
export async function saveShare(input: ShareInput): Promise<ActionResult> {
  await requireSession();
  const parsed = shareInputSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  await repository.saveShare(parsed.data);
  revalidateShare();
  return { ok: true };
}

export async function stopSharing(): Promise<ActionResult> {
  await requireSession();
  await repository.deleteShare();
  revalidateShare();
  return { ok: true };
}

export async function setShareChoice(choice: ShareChoice): Promise<ActionResult> {
  await requireSession();
  const parsed = shareChoiceSchema.safeParse(choice);
  if (!parsed.success || !(await repository.setShareChoice(parsed.data))) return failure("Ce choix n'existe plus, recharge la page");
  revalidateShare();
  return { ok: true };
}

export async function saveRepayment(input: RepaymentInput): Promise<ActionResult> {
  await requireSession();
  const parsed = repaymentInputSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { amount, date } = parsed.data;
  if (date.toISOString().slice(0, 10) > todayIso()) return failure("Vérifie les champs en rouge", { date: "Date dans le futur" });
  if (!(await repository.createRepayment(amount, date))) return failure("Ce partage n'existe plus");
  revalidateShare();
  return { ok: true };
}

export async function deleteRepayment(id: string): Promise<ActionResult> {
  await requireSession();
  const parsed = z.string().min(1).max(64).safeParse(id);
  if (!parsed.success || !(await repository.deleteRepayment(parsed.data))) return failure("Ce remboursement n'existe plus");
  revalidateShare();
  return { ok: true };
}

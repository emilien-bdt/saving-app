import { z } from "zod";
import { positiveAmountSchema } from "@/shared/lib/money";

const calendarDate = z.iso.date({ error: "Date invalide" }).transform((value) => new Date(`${value}T00:00:00Z`));

export const shareInputSchema = z.object({
  partnerName: z.string().trim().min(1, "Prénom requis").max(40, "Prénom trop long"),
  startDate: calendarDate,
});
export type ShareInput = z.input<typeof shareInputSchema>;
export type ShareData = z.output<typeof shareInputSchema>;

export const repaymentInputSchema = z.object({ amount: positiveAmountSchema, date: calendarDate });
export type RepaymentInput = z.input<typeof repaymentInputSchema>;

/** `labelKey` null = the whole category. */
export const shareChoiceSchema = z.object({
  categoryId: z.string().min(1).max(64),
  labelKey: z.string().min(1).max(200).nullable(),
  shared: z.boolean(),
});
export type ShareChoice = z.infer<typeof shareChoiceSchema>;

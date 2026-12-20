import { z } from "zod";
import { normalizeWeekdays } from "../domain/repeat";

const isoDate = z.iso.date({ error: "Date invalide" });
const toDate = (value: string) => new Date(`${value}T00:00:00Z`);
const nullableDate = z.union([z.literal(""), isoDate, z.null()]).transform((value) => (value ? toDate(value) : null));

export const titleSchema = z.string().trim().min(1, "Titre obligatoire").max(200, "200 caractères maximum");

export const repeatSchema = z
  .object({
    unit: z.enum(["DAY", "WEEK", "MONTH", "YEAR"]),
    interval: z.number().int().min(1, "Au moins 1").max(999, "999 maximum"),
    weekdays: z.array(z.number().int().min(0).max(6)).max(7).readonly(),
  })
  .transform((rule) => ({ ...rule, weekdays: rule.unit === "WEEK" ? normalizeWeekdays(rule.weekdays) : [] }));

/** Quick add: title + what the "Ajouter une tâche" bar and the current view set. */
export const newTaskSchema = z.object({
  title: titleSchema,
  /** null = "Tâches" (no list). */
  listId: z.string().min(1).max(64).nullable(),
  dueDate: nullableDate,
  myDay: z.boolean(),
  important: z.boolean(),
  reminderAt: z.iso.datetime({ error: "Rappel invalide" }).nullable(),
  repeat: repeatSchema.nullable(),
  assigneeId: z.string().min(1).max(64).nullable(),
});
export type NewTaskInput = z.input<typeof newTaskSchema>;
export type ParsedNewTask = z.output<typeof newTaskSchema>;

/** One field of the detail panel at a time (each change is saved at once). */
export const taskPatchSchema = z
  .object({
    title: titleSchema,
    note: z
      .string()
      .max(2000, "2 000 caractères maximum")
      .transform((value) => (value.trim() ? value : null)),
    dueDate: nullableDate,
    important: z.boolean(),
    myDay: z.boolean(),
    reminderAt: z.iso.datetime({ error: "Rappel invalide" }).nullable(),
    repeat: repeatSchema.nullable(),
    listId: z.string().min(1).max(64).nullable(),
    assigneeId: z.string().min(1).max(64).nullable(),
  })
  .partial();
export type TaskPatchInput = z.input<typeof taskPatchSchema>;
export type ParsedTaskPatch = z.output<typeof taskPatchSchema>;

export const listInputSchema = z.object({
  name: z.string().trim().min(1, "Nom obligatoire").max(60, "60 caractères maximum"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Couleur invalide"),
  /** One emoji (or none). */
  emoji: z
    .string()
    .trim()
    .max(16, "Un seul emoji")
    .transform((value) => value || null),
  /** Shared with the household (every member sees its tasks). */
  shared: z.boolean().default(false),
  /** Folder (one of the person's own); null = none. */
  groupId: z.string().min(1).max(64).nullable().default(null),
});
export type ListInput = z.input<typeof listInputSchema>;

export const sortSchema = z.object({
  mode: z.enum(["MANUAL", "IMPORTANCE", "DUE_DATE", "ALPHABETICAL", "CREATED"]),
  reversed: z.boolean(),
});

export const idSchema = z.string().min(1).max(64);

/** First message per field (form fields are flat). */
export function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) fieldErrors[String(issue.path[0] ?? "form")] ??= issue.message;
  return fieldErrors;
}

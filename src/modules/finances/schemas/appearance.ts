import { z } from "zod";
import { ICON_NAMES, type IconName } from "../domain/icons";
import { CATEGORY_KINDS } from "../domain/types";

const isIconName = (value: string): value is IconName => (ICON_NAMES as readonly string[]).includes(value);

const name = z.string().trim().min(1, "Nom requis").max(60, "Nom trop long");
const color = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Couleur invalide")
  .transform((value) => value.toLowerCase());
const icon = z
  .string()
  .nullish()
  .refine((value) => !value || isIconName(value), "Icône inconnue")
  .transform((value) => (value && isIconName(value) ? value : null));

/** Category typed by the user. */
export const categoryInputSchema = z.object({
  name,
  kind: z.enum(CATEGORY_KINDS),
  parentId: z
    .string()
    .trim()
    .max(64)
    .nullish()
    .transform((value) => (value ? value : null)),
  color,
  icon,
});
export type CategoryInput = z.input<typeof categoryInputSchema>;
export type CategoryData = z.output<typeof categoryInputSchema>;

/** Project (« Noël 2026 ») typed by the user. */
export const projectInputSchema = z.object({ name, color, icon });
export type ProjectInput = z.input<typeof projectInputSchema>;
export type ProjectData = z.output<typeof projectInputSchema>;

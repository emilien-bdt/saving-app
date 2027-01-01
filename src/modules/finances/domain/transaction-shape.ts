import type { TransactionType } from "./types";

export type TransactionShape = {
  type: TransactionType;
  accountId: string;
  toAccountId?: string | null;
  categoryId?: string | null;
  projectId?: string | null;
};

export type ShapeIssue = { field: "toAccountId" | "categoryId" | "projectId"; message: string };

/**
 * Same rules as the CHECK constraints of the migration:
 * TRANSFER → destination account (≠ source), no category, no project;
 * EXPENSE / INCOME → category, no destination account.
 */
export function checkTransactionShape({ type, accountId, toAccountId, categoryId, projectId }: TransactionShape): ShapeIssue[] {
  const issues: ShapeIssue[] = [];
  if (type === "TRANSFER") {
    if (!toAccountId) issues.push({ field: "toAccountId", message: "Compte de destination requis" });
    else if (toAccountId === accountId)
      issues.push({ field: "toAccountId", message: "Le compte de destination doit être différent" });
    if (categoryId) issues.push({ field: "categoryId", message: "Un virement n'a pas de catégorie" });
    if (projectId) issues.push({ field: "projectId", message: "Un virement n'a pas de projet" });
  } else {
    if (!categoryId) issues.push({ field: "categoryId", message: "Catégorie requise" });
    if (toAccountId) issues.push({ field: "toAccountId", message: "Seul un virement a un compte de destination" });
  }
  return issues;
}

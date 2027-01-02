import type { Cents } from "@/shared/lib/money";
import { normalizeLabel } from "./labels";
import type { TransactionStatus, TransactionType } from "./types";

export type ProjectState = { id: string; name: string; archived: boolean };

/** null = the name can be used. */
export function checkProjectName(input: { id: string | null; name: string }, projects: readonly ProjectState[]): string | null {
  const key = normalizeLabel(input.name);
  const duplicate = projects.find((project) => project.id !== input.id && normalizeLabel(project.name) === key);
  if (!duplicate) return null;
  return duplicate.archived ? "Ce nom est celui d'un projet terminé" : "Ce nom est déjà utilisé";
}

export type ProjectTransaction = {
  /** "AAAA-MM-JJ" */
  dateIso: string;
  type: TransactionType;
  status: TransactionStatus;
  amountCents: Cents;
  categoryId: string | null;
};

export type ProjectSummary = {
  count: number;
  spentCents: Cents;
  /** Incomes of the project: refunds, contributions of other people. */
  receivedCents: Cents;
  /** What the occasion really costs: spent − received. */
  costCents: Cents;
  /** Part of `spentCents` still planned (not cleared). */
  plannedCents: Cents;
  firstDateIso: string | null;
  lastDateIso: string | null;
  /** Expenses by category (most precise level), biggest first; `share` of what was spent, 0–1. */
  categories: { categoryId: string; count: number; cents: Cents; share: number }[];
};

/** What an occasion cost, whatever the months and the categories (planned operations included). */
export function summarizeProject(transactions: readonly ProjectTransaction[]): ProjectSummary {
  let spentCents = 0;
  let receivedCents = 0;
  let plannedCents = 0;
  const byCategory = new Map<string, { count: number; cents: Cents }>();
  for (const transaction of transactions) {
    if (transaction.type === "INCOME") receivedCents += transaction.amountCents;
    if (transaction.type !== "EXPENSE") continue;
    spentCents += transaction.amountCents;
    if (transaction.status === "PLANNED") plannedCents += transaction.amountCents;
    if (!transaction.categoryId) continue;
    const line = byCategory.get(transaction.categoryId) ?? { count: 0, cents: 0 };
    byCategory.set(transaction.categoryId, { count: line.count + 1, cents: line.cents + transaction.amountCents });
  }
  const dates = transactions.map((transaction) => transaction.dateIso).sort();
  return {
    count: transactions.length,
    spentCents,
    receivedCents,
    costCents: spentCents - receivedCents,
    plannedCents,
    firstDateIso: dates[0] ?? null,
    lastDateIso: dates.at(-1) ?? null,
    categories: [...byCategory.entries()]
      .map(([categoryId, line]) => ({ categoryId, ...line, share: spentCents > 0 ? line.cents / spentCents : 0 }))
      .sort((a, b) => b.cents - a.cents),
  };
}

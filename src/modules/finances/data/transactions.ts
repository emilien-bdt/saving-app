import type { Prisma } from "@/generated/prisma/client";
import { requireSession } from "@/shared/auth/server";
import { db } from "@/shared/lib/db";
import type { TransactionFilters } from "../domain/list-filters";
import { monthRange, type YearMonth } from "../domain/period";
import type { ReferencedAccount, ReferencedCategory, ReferencedProject } from "../domain/reference-check";
import type { CategoryKind, TransactionStatus } from "../domain/types";
import type { TransactionData } from "../schemas/transaction";
import type { TransactionItem } from "../view-models";

/** Columns of a list row (see toTransactionItem). */
export const transactionSelect = {
  id: true,
  date: true,
  dayUnknown: true,
  amountCents: true,
  type: true,
  status: true,
  label: true,
  labelKey: true,
  note: true,
  accountId: true,
  toAccountId: true,
  categoryId: true,
  projectId: true,
} satisfies Prisma.TransactionSelect;

export const toTransactionItem = ({ date, ...row }: Prisma.TransactionGetPayload<{ select: typeof transactionSelect }>): TransactionItem => ({
  ...row,
  dateIso: date.toISOString().slice(0, 10),
});

export async function listMonthTransactions(
  month: YearMonth,
  filters: TransactionFilters,
  /** Accounts of `filters.group` (see accountIdsOfGroup). */
  groupAccountIds: readonly string[] = [],
): Promise<TransactionItem[]> {
  const { userId } = await requireSession();
  const { start, end } = monthRange(month);
  const conditions: Prisma.TransactionWhereInput[] = [{ userId }, { date: { gte: start, lt: end } }];
  if (filters.accountId) {
    conditions.push({ OR: [{ accountId: filters.accountId }, { toAccountId: filters.accountId }] });
  }
  if (filters.group) {
    const ids = [...groupAccountIds];
    conditions.push({ OR: [{ accountId: { in: ids } }, { toAccountId: { in: ids } }] });
  }
  if (filters.categoryId) {
    conditions.push({ OR: [{ categoryId: filters.categoryId }, { category: { parentId: filters.categoryId } }] });
  }
  if (filters.projectId) conditions.push({ projectId: filters.projectId });
  if (filters.status) conditions.push({ status: filters.status });
  if (filters.query) {
    conditions.push({
      OR: [
        { label: { contains: filters.query, mode: "insensitive" } },
        { note: { contains: filters.query, mode: "insensitive" } },
      ],
    });
  }

  const rows = await db.transaction.findMany({
    where: { AND: conditions },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    select: transactionSelect,
  });
  return rows.map(toTransactionItem);
}

export async function findReferences(data: {
  accountId: string;
  toAccountId: string | null;
  categoryId: string | null;
  projectId: string | null;
}): Promise<{
  account: ReferencedAccount | null;
  toAccount: ReferencedAccount | null;
  category: ReferencedCategory | null;
  /** undefined: no project asked for; null: not found. */
  project: ReferencedProject | null | undefined;
}> {
  const { userId } = await requireSession();
  const accountSelect = { id: true, archivedAt: true } as const;
  const [account, toAccount, category, project] = await Promise.all([
    db.account.findUnique({ where: { id: data.accountId, userId }, select: accountSelect }),
    data.toAccountId ? db.account.findUnique({ where: { id: data.toAccountId, userId }, select: accountSelect }) : null,
    data.categoryId
      ? db.category.findUnique({ where: { id: data.categoryId, userId }, select: { id: true, kind: true, archivedAt: true } })
      : null,
    data.projectId ? db.project.findUnique({ where: { id: data.projectId, userId }, select: { id: true, archivedAt: true } }) : undefined,
  ]);
  const toReference = (row: { id: string; archivedAt: Date | null } | null) =>
    row ? { id: row.id, archived: row.archivedAt !== null } : null;
  return {
    account: toReference(account),
    toAccount: toReference(toAccount),
    category: category ? { id: category.id, kind: category.kind, archived: category.archivedAt !== null } : null,
    project: project === undefined ? undefined : toReference(project),
  };
}

export async function findTransactionReferences(id: string) {
  const { userId } = await requireSession();
  return db.transaction.findUnique({ where: { id, userId }, select: { accountId: true, toAccountId: true, categoryId: true, projectId: true } });
}

/** Returns the id of the new transaction. */
export async function createTransaction(data: TransactionData): Promise<string> {
  const { userId } = await requireSession();
  const { id } = await db.transaction.create({ data: { ...data, userId }, select: { id: true } });
  return id;
}

export async function updateTransaction(id: string, data: TransactionData): Promise<void> {
  const { userId } = await requireSession();
  await db.transaction.update({ where: { id, userId }, data });
}

/** Returns false when the transaction no longer exists. */
export async function deleteTransaction(id: string): Promise<boolean> {
  const { userId } = await requireSession();
  const { count } = await db.transaction.deleteMany({ where: { id, userId } });
  return count > 0;
}

export async function setTransactionStatus(id: string, status: TransactionStatus): Promise<boolean> {
  const { userId } = await requireSession();
  const { count } = await db.transaction.updateMany({ where: { id, userId }, data: { status } });
  return count > 0;
}

/** Files operations in a project (null = out of any project); transfers never belong to one. Returns how many changed. */
export async function assignProject(ids: readonly string[], projectId: string | null): Promise<number> {
  const { userId } = await requireSession();
  const { count } = await db.transaction.updateMany({ where: { userId, id: { in: [...ids] }, type: { not: "TRANSFER" } }, data: { projectId } });
  return count;
}

/** Changes the category of operations of the same kind (an expense never gets an income category). */
export async function assignCategory(ids: readonly string[], category: { id: string; kind: CategoryKind }): Promise<number> {
  const { userId } = await requireSession();
  const { count } = await db.transaction.updateMany({ where: { userId, id: { in: [...ids] }, type: category.kind }, data: { categoryId: category.id } });
  return count;
}

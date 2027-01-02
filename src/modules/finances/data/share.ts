import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { requireSession } from "@/shared/auth/server";
import { db } from "@/shared/lib/db";
import { todayIso } from "@/shared/lib/today";
import {
  computeShare,
  type ShareExpense,
  type ShareGroup,
  type ShareRule,
  setGroupShared,
  setMerchantShared,
  sinceAfter,
} from "../domain/share";
import { buildLabelSuggestions } from "../domain/suggestions";
import type { ShareChoice, ShareData } from "../schemas/share";

const isoDate = (date: Date) => date.toISOString().slice(0, 10);
const utcDate = (iso: string) => new Date(`${iso}T00:00:00Z`);

type Client = Prisma.TransactionClient;

/** The share of the signed-in user, or null when it is not set up. */
export const getShare = cache(async () => {
  const { userId } = await requireSession();
  return loadShare(db, userId);
});

async function loadShare(client: Client, userId: string) {
  const share = await client.share.findUnique({
    where: { userId },
    include: { rules: { orderBy: { createdAt: "asc" } }, repayments: { orderBy: [{ date: "desc" }, { createdAt: "desc" }] } },
  });
  if (!share) return null;
  const rules: ShareRule[] = share.rules.map(({ categoryId, labelKey, shared, since }) => ({
    categoryId,
    labelKey,
    shared,
    sinceIso: since ? isoDate(since) : null,
  }));
  return {
    id: share.id,
    partnerName: share.partnerName,
    startIso: isoDate(share.startDate),
    rules,
    repayments: share.repayments.map(({ id, date, amountCents, dueCents }) => ({ id, dateIso: isoDate(date), amountCents, dueCents })),
  };
}
type LoadedShare = NonNullable<Awaited<ReturnType<typeof loadShare>>>;

/** Cleared expenses that may be shared and that no repayment has settled. */
async function listOpenExpenses(client: Client, userId: string, share: LoadedShare, until?: Date): Promise<ShareExpense[]> {
  const categoryIds = share.rules.flatMap((rule) => (rule.shared && rule.categoryId ? [rule.categoryId] : []));
  const labelKeys = share.rules.flatMap((rule) => (rule.shared && rule.labelKey ? [rule.labelKey] : []));
  if (categoryIds.length + labelKeys.length === 0) return [];
  const rows = await client.transaction.findMany({
    where: {
      userId,
      type: "EXPENSE",
      status: "CLEARED",
      date: { gte: utcDate(share.startIso), ...(until ? { lte: until } : {}) },
      shareSettlement: { is: null },
      OR: [{ categoryId: { in: categoryIds } }, { labelKey: { in: labelKeys } }],
    },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    select: { id: true, date: true, label: true, labelKey: true, categoryId: true, amountCents: true },
  });
  return rows.map(({ date, ...row }) => ({ ...row, dateIso: isoDate(date) }));
}

export async function getShareBalance(share: LoadedShare) {
  const { userId } = await requireSession();
  const [expenses, categories] = await Promise.all([
    listOpenExpenses(db, userId, share),
    db.category.findMany({ where: { userId }, select: { id: true, name: true } }),
  ]);
  return computeShare(expenses, share.rules, share.repayments, new Map(categories.map(({ id, name }) => [id, name])));
}

/** Expense categories with their merchants of the last 12 months (and every merchant already chosen). */
export const getShareGroups = cache(async (): Promise<ShareGroup[]> => {
  const { userId } = await requireSession();
  const share = await getShare();
  const [categories, usages] = await Promise.all([
    db.category.findMany({
      where: { userId, kind: "EXPENSE" },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { parent: { select: { sortOrder: true } }, _count: { select: { children: true } } },
    }),
    db.transaction.groupBy({
      by: ["labelKey", "label", "categoryId"],
      where: { userId, type: "EXPENSE" },
      _count: { _all: true },
      _max: { date: true },
    }),
  ]);

  const today = todayIso();
  const oldest = `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`;
  const visible = new Set((share?.rules ?? []).flatMap((rule) => (rule.labelKey ? [rule.labelKey] : [])));
  const labelUsages = usages.map((row) => ({
    labelKey: row.labelKey,
    label: row.label,
    type: "EXPENSE" as const,
    categoryId: row.categoryId,
    count: row._count._all,
    lastDateIso: row._max.date ? isoDate(row._max.date) : "",
  }));
  for (const usage of labelUsages) if (usage.lastDateIso >= oldest) visible.add(usage.labelKey);

  const merchants = buildLabelSuggestions(labelUsages, Number.POSITIVE_INFINITY).filter(({ labelKey }) => labelKey && visible.has(labelKey));
  const chosen = new Set((share?.rules ?? []).map((rule) => rule.categoryId));
  return categories
    .map((category) => ({
      category,
      order: category.parent?.sortOrder ?? category.sortOrder,
      merchants: merchants
        .filter((merchant) => merchant.categoryId === category.id)
        .map(({ labelKey, label }) => ({ labelKey, label })),
    }))
    .filter(
      ({ category, merchants: own }) =>
        own.length > 0 || chosen.has(category.id) || (category.archivedAt === null && category._count.children === 0),
    )
    .sort((a, b) => a.order - b.order)
    .map(({ category, merchants: own }) => ({
      categoryId: category.id,
      name: category.name,
      color: category.color,
      icon: category.icon,
      merchants: own,
    }));
});

/** First name of the only other member of the household, to pre-fill the form. */
export async function suggestPartnerName(): Promise<string> {
  const { userId, householdId } = await requireSession();
  const others = await db.user.findMany({ where: { householdId, active: true, id: { not: userId } }, select: { name: true }, take: 2 });
  return others.length === 1 ? (others[0]?.name.split(" ")[0] ?? "") : "";
}

export async function saveShare(data: ShareData): Promise<void> {
  const { userId } = await requireSession();
  await db.share.upsert({ where: { userId }, create: { ...data, userId }, update: data });
}

/** Stops sharing: choices and repayments are deleted, the transactions stay. */
export async function deleteShare(): Promise<void> {
  const { userId } = await requireSession();
  await db.share.deleteMany({ where: { userId } });
}

/** Returns false when the share or the category no longer exists. */
export async function setShareChoice({ categoryId, labelKey, shared }: ShareChoice): Promise<boolean> {
  const { userId } = await requireSession();
  const [share, groups] = await Promise.all([getShare(), getShareGroups()]);
  const group = groups.find((candidate) => candidate.categoryId === categoryId);
  if (!share || !group) return false;
  if (labelKey !== null && !group.merchants.some((merchant) => merchant.labelKey === labelKey)) return false;

  const since = sinceAfter(share.repayments[0]?.dateIso ?? null);
  const next =
    labelKey === null
      ? setGroupShared(share.rules, group, shared, since)
      : setMerchantShared(share.rules, categoryId, labelKey, shared, since);
  const removed = share.rules.filter((rule) => !next.includes(rule));
  const added = next.filter((rule) => !share.rules.includes(rule));
  await db.$transaction([
    ...removed.map((rule) =>
      db.shareRule.deleteMany({ where: { shareId: share.id, categoryId: rule.categoryId, labelKey: rule.labelKey, share: { userId } } }),
    ),
    db.shareRule.createMany({
      data: added.map(({ sinceIso, ...rule }) => ({ ...rule, shareId: share.id, since: sinceIso ? utcDate(sinceIso) : null })),
      skipDuplicates: true,
    }),
  ]);
  return true;
}

/** Settles the shared expenses up to the repayment date: their half is frozen in the repayment. */
export async function createRepayment(amountCents: number, date: Date): Promise<boolean> {
  const { userId } = await requireSession();
  return db.$transaction(async (tx) => {
    const share = await loadShare(tx, userId);
    if (!share) return false;
    const { openCents, lines } = computeShare(await listOpenExpenses(tx, userId, share, date), share.rules, [], new Map());
    await tx.shareRepayment.create({
      data: {
        shareId: share.id,
        date,
        amountCents,
        dueCents: openCents,
        settlements: {
          createMany: { data: lines.flatMap((line) => line.expenses.map((expense) => ({ transactionId: expense.id }))) },
        },
      },
    });
    return true;
  });
}

/** Its expenses become due again. */
export async function deleteRepayment(id: string): Promise<boolean> {
  const { userId } = await requireSession();
  const { count } = await db.shareRepayment.deleteMany({ where: { id, share: { userId } } });
  return count > 0;
}

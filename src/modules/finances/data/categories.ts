import { requireSession } from "@/shared/auth/server";
import { db } from "@/shared/lib/db";
import { type CategoryState, nextCategorySortOrder } from "../domain/categories";
import type { CategoryData } from "../schemas/appearance";

/** Every category with what the rules need (usage counts). */
export async function getCategoryStates(): Promise<CategoryState[]> {
  const { userId } = await requireSession();
  const categories = await db.category.findMany({
    where: { userId },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { transactions: true, recurringRules: true } } },
  });
  return categories.map((category) => ({
    id: category.id,
    name: category.name,
    kind: category.kind,
    parentId: category.parentId,
    archived: category.archivedAt !== null,
    sortOrder: category.sortOrder,
    usageCount: category._count.transactions + category._count.recurringRules,
  }));
}

/** Returns the id of the new category. */
export async function createCategory(data: CategoryData, categories: readonly CategoryState[]): Promise<string> {
  const { userId } = await requireSession();
  const { id } = await db.category.create({
    data: { ...data, userId, sortOrder: nextCategorySortOrder(data, categories) },
    select: { id: true },
  });
  return id;
}

export async function updateCategory(id: string, data: CategoryData, categories: readonly CategoryState[]): Promise<void> {
  const { userId } = await requireSession();
  const moved = categories.find((category) => category.id === id)?.parentId !== data.parentId;
  await db.category.update({
    where: { id, userId },
    data: { ...data, ...(moved ? { sortOrder: nextCategorySortOrder(data, categories) } : {}) },
  });
}

export async function setCategoryArchived(id: string, archived: boolean): Promise<void> {
  const { userId } = await requireSession();
  await db.category.update({ where: { id, userId }, data: { archivedAt: archived ? new Date() : null } });
}

export async function deleteCategory(id: string): Promise<void> {
  const { userId } = await requireSession();
  await db.category.delete({ where: { id, userId } });
}

export async function setCategorySortOrders(updates: readonly { id: string; sortOrder: number }[]): Promise<void> {
  const { userId } = await requireSession();
  await db.$transaction(updates.map(({ id, sortOrder }) => db.category.update({ where: { id, userId }, data: { sortOrder } })));
}

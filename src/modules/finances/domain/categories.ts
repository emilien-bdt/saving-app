import { normalizeLabel } from "./labels";
import type { CategoryKind } from "./types";

/** What the rules need to know about an existing category. */
export type CategoryState = {
  id: string;
  name: string;
  kind: CategoryKind;
  parentId: string | null;
  archived: boolean;
  sortOrder: number;
  /** Transactions and recurring rules using the category itself (not its subcategories). */
  usageCount: number;
};

export type CategoryIssue = { field: string; message: string };

const GONE = "Cette catégorie n'existe plus";

/** Creation (id = null) or update of a category / subcategory (one level only). */
export function checkCategorySave(
  input: { id: string | null; name: string; kind: CategoryKind; parentId: string | null },
  categories: readonly CategoryState[],
): CategoryIssue[] {
  const issues: CategoryIssue[] = [];
  const existing = input.id ? categories.find((category) => category.id === input.id) : undefined;
  if (input.id && !existing) return [{ field: "form", message: GONE }];
  if (existing && existing.kind !== input.kind) {
    issues.push({ field: "kind", message: "Une catégorie reste de dépense ou de revenu" });
  }

  if (input.parentId) {
    const parent = categories.find((category) => category.id === input.parentId);
    if (!parent || parent.id === input.id) issues.push({ field: "parentId", message: "Catégorie parente introuvable" });
    else if (parent.parentId) issues.push({ field: "parentId", message: "Une sous-catégorie ne peut pas en contenir d'autres" });
    else if (parent.kind !== input.kind) issues.push({ field: "parentId", message: "La catégorie parente n'est pas du même type" });
    else if (parent.archived && existing?.parentId !== parent.id) issues.push({ field: "parentId", message: "Cette catégorie est archivée" });
    if (existing && categories.some((category) => category.parentId === existing.id)) {
      issues.push({ field: "parentId", message: "Elle a des sous-catégories : elle ne peut pas en devenir une" });
    }
  }

  const key = normalizeLabel(input.name);
  const duplicate = categories.find(
    (category) =>
      category.id !== input.id &&
      category.kind === input.kind &&
      category.parentId === input.parentId &&
      normalizeLabel(category.name) === key,
  );
  if (duplicate) {
    issues.push({ field: "name", message: duplicate.archived ? "Ce nom est celui d'une catégorie archivée" : "Ce nom est déjà utilisé" });
  }
  return issues;
}

/** null = allowed. */
export function checkCategoryArchive(id: string, categories: readonly CategoryState[]): string | null {
  if (!categories.some((category) => category.id === id)) return GONE;
  const children = categories.filter((category) => category.parentId === id && !category.archived);
  return children.length > 0 ? `Archive d'abord ses sous-catégories (${children.map((child) => child.name).join(", ")})` : null;
}

export function checkCategoryUnarchive(id: string, categories: readonly CategoryState[]): string | null {
  const category = categories.find((candidate) => candidate.id === id);
  if (!category) return GONE;
  const parent = categories.find((candidate) => candidate.id === category.parentId);
  return parent?.archived ? `Désarchive d'abord ${parent.name}` : null;
}

/** A used category is archived, never deleted (its history stays). */
export function checkCategoryDelete(id: string, categories: readonly CategoryState[]): string | null {
  const category = categories.find((candidate) => candidate.id === id);
  if (!category) return GONE;
  if (category.usageCount > 0) return "Cette catégorie a des opérations : archive-la plutôt";
  if (categories.some((candidate) => candidate.parentId === id)) return "Supprime d'abord ses sous-catégories";
  return null;
}

/**
 * Categories offered for an operation: the most precise level. A category divided into subcategories
 * is only offered when it already has operations of its own (« Sorties » used before being divided).
 */
export function isSelectableCategory(
  category: Pick<CategoryState, "id" | "archived" | "usageCount">,
  categories: readonly Pick<CategoryState, "parentId" | "archived">[],
): boolean {
  if (category.archived) return false;
  return category.usageCount > 0 || !categories.some((candidate) => candidate.parentId === category.id && !candidate.archived);
}

/** Same list on screen: same parent, same kind, active only. */
const siblingsOf = (category: CategoryState, categories: readonly CategoryState[]) =>
  categories
    .filter((candidate) => !candidate.archived && candidate.parentId === category.parentId && candidate.kind === category.kind)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "fr"));

/** One place up (-1) or down (+1): sort orders to write, [] when nothing moves, null if unknown. */
export function moveCategory(id: string, direction: -1 | 1, categories: readonly CategoryState[]): { id: string; sortOrder: number }[] | null {
  const category = categories.find((candidate) => candidate.id === id);
  if (!category) return null;
  const siblings = siblingsOf(category, categories);
  const index = siblings.findIndex((candidate) => candidate.id === id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= siblings.length) return [];
  const reordered = siblings.filter((candidate) => candidate.id !== id);
  reordered.splice(target, 0, category);
  return reordered.flatMap((candidate, sortOrder) => (candidate.sortOrder === sortOrder ? [] : [{ id: candidate.id, sortOrder }]));
}

/** Sort order of a new category: after its future siblings. */
export function nextCategorySortOrder(category: { kind: CategoryKind; parentId: string | null }, categories: readonly CategoryState[]): number {
  return categories
    .filter((candidate) => candidate.parentId === category.parentId && candidate.kind === category.kind)
    .reduce((max, candidate) => Math.max(max, candidate.sortOrder + 1), 0);
}

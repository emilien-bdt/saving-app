import { checkCategoryDelete } from "../domain/categories";
import type { CategorySettingsItem } from "../view-models";
import { getCategoryStates } from "./categories";
import { getTransactionFormOptions } from "./form-options";

/** Paramètres › Catégories. */
export async function getCategoriesForSettings(): Promise<CategorySettingsItem[]> {
  const [{ categories }, states] = await Promise.all([getTransactionFormOptions(), getCategoryStates()]);
  const usage = new Map(states.map((state) => [state.id, state.usageCount]));
  return categories.map(({ id, name, kind, color, icon, parentId, parentName, archived }) => ({
    id,
    name,
    kind,
    color,
    icon,
    parentId,
    parentName,
    archived,
    usageCount: usage.get(id) ?? 0,
    canDelete: checkCategoryDelete(id, states) === null,
  }));
}

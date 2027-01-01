import { describe, expect, it } from "vitest";
import {
  type CategoryState,
  checkCategoryArchive,
  checkCategoryDelete,
  checkCategorySave,
  checkCategoryUnarchive,
  isSelectableCategory,
  moveCategory,
  nextCategorySortOrder,
} from "./categories";

const category = (overrides: Partial<CategoryState> & { id: string }): CategoryState => ({
  name: overrides.id,
  kind: "EXPENSE",
  parentId: null,
  archived: false,
  sortOrder: 0,
  usageCount: 0,
  ...overrides,
});

const categories = [
  category({ id: "fixes", name: "Charges fixes", sortOrder: 0 }),
  category({ id: "abos", name: "Abonnements", parentId: "fixes", usageCount: 12 }),
  category({ id: "sorties", name: "Sorties", sortOrder: 1, usageCount: 40 }),
  category({ id: "restos", name: "Restaurants", parentId: "sorties" }),
  category({ id: "cadeaux", name: "Cadeaux", sortOrder: 2 }),
  category({ id: "vieux", name: "Déménagement", sortOrder: 3, archived: true, usageCount: 3 }),
  category({ id: "apports", name: "Apports", kind: "INCOME", usageCount: 30 }),
];

const save = (input: Partial<Parameters<typeof checkCategorySave>[0]>) =>
  checkCategorySave({ id: null, name: "Nouvelle", kind: "EXPENSE", parentId: null, ...input }, categories).map((issue) => issue.field);

describe("checkCategorySave", () => {
  it("accepts a new category or subcategory", () => {
    expect(save({})).toEqual([]);
    expect(save({ parentId: "cadeaux" })).toEqual([]);
  });
  it("refuses a name already used at the same place, accents and case aside", () => {
    expect(save({ name: "CADEAUX " })).toEqual(["name"]);
    expect(save({ name: "demenagement" })).toEqual(["name"]);
    expect(save({ name: "Cadeaux", kind: "INCOME" })).toEqual([]);
    expect(save({ name: "Cadeaux", parentId: "sorties" })).toEqual([]);
    expect(save({ id: "cadeaux", name: "cadeaux" })).toEqual([]);
  });
  it("keeps one level of subcategories, of the same kind", () => {
    expect(save({ parentId: "abos" })).toEqual(["parentId"]);
    expect(save({ parentId: "apports" })).toEqual(["parentId"]);
    expect(save({ parentId: "vieux" })).toEqual(["parentId"]);
    expect(save({ parentId: "inconnu" })).toEqual(["parentId"]);
    expect(save({ id: "fixes", name: "Charges fixes", parentId: "cadeaux" })).toEqual(["parentId"]);
    expect(save({ id: "cadeaux", name: "Cadeaux", parentId: "cadeaux" })).toEqual(["parentId"]);
  });
  it("never changes the kind, and needs an existing category", () => {
    expect(save({ id: "cadeaux", name: "Cadeaux", kind: "INCOME" })).toEqual(["kind"]);
    expect(save({ id: "inconnu" })).toEqual(["form"]);
  });
});

describe("archive and delete", () => {
  it("archives a category once its subcategories are", () => {
    expect(checkCategoryArchive("sorties", categories)).toContain("Restaurants");
    expect(checkCategoryArchive("cadeaux", categories)).toBeNull();
    expect(checkCategoryUnarchive("vieux", categories)).toBeNull();
    const archived = [category({ id: "a", archived: true }), category({ id: "b", parentId: "a", archived: true })];
    expect(checkCategoryUnarchive("b", archived)).toContain("a");
  });
  it("deletes only what was never used", () => {
    expect(checkCategoryDelete("cadeaux", categories)).toBeNull();
    expect(checkCategoryDelete("abos", categories)).toContain("archive");
    expect(checkCategoryDelete("fixes", categories)).toContain("sous-catégories");
  });
});

describe("isSelectableCategory", () => {
  const selectable = (id: string, list = categories) => isSelectableCategory(list.find((item) => item.id === id) as CategoryState, list);
  it("offers the most precise level, and a divided category that already has operations", () => {
    expect(selectable("fixes")).toBe(false);
    expect(selectable("abos")).toBe(true);
    expect(selectable("sorties")).toBe(true);
    expect(selectable("vieux")).toBe(false);
  });
  it("offers the parent again when its subcategories are archived", () => {
    expect(selectable("p", [category({ id: "p" }), category({ id: "c", parentId: "p", archived: true })])).toBe(true);
  });
});

describe("order", () => {
  it("moves among the siblings and writes only what changes", () => {
    expect(moveCategory("cadeaux", -1, categories)).toEqual([
      { id: "cadeaux", sortOrder: 1 },
      { id: "sorties", sortOrder: 2 },
    ]);
    expect(moveCategory("cadeaux", 1, categories)).toEqual([]);
    expect(moveCategory("inconnu", 1, categories)).toBeNull();
  });
  it("adds a new category after its siblings", () => {
    expect(nextCategorySortOrder({ kind: "EXPENSE", parentId: null }, categories)).toBe(4);
    expect(nextCategorySortOrder({ kind: "INCOME", parentId: null }, categories)).toBe(1);
    expect(nextCategorySortOrder({ kind: "EXPENSE", parentId: "cadeaux" }, categories)).toBe(0);
  });
});

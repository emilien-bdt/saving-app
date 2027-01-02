import { describe, expect, it } from "vitest";
import { checkProjectName, type ProjectTransaction, summarizeProject } from "./projects";

const operation = (overrides: Partial<ProjectTransaction>): ProjectTransaction => ({
  dateIso: "2026-12-10",
  type: "EXPENSE",
  status: "CLEARED",
  amountCents: 1000,
  categoryId: "cadeaux",
  ...overrides,
});

describe("summarizeProject", () => {
  it("adds up every month and category, and deducts what was received", () => {
    const summary = summarizeProject([
      operation({ amountCents: 6000, dateIso: "2026-11-28" }),
      operation({ amountCents: 3000 }),
      operation({ amountCents: 9000, categoryId: "courses", dateIso: "2026-12-23" }),
      operation({ amountCents: 2000, categoryId: "deplacements", dateIso: "2027-01-02", status: "PLANNED" }),
      operation({ amountCents: 4000, type: "INCOME", categoryId: "apports" }),
    ]);
    expect(summary).toMatchObject({
      count: 5,
      spentCents: 20000,
      receivedCents: 4000,
      costCents: 16000,
      plannedCents: 2000,
      firstDateIso: "2026-11-28",
      lastDateIso: "2027-01-02",
    });
    expect(summary.categories).toEqual([
      { categoryId: "cadeaux", count: 2, cents: 9000, share: 0.45 },
      { categoryId: "courses", count: 1, cents: 9000, share: 0.45 },
      { categoryId: "deplacements", count: 1, cents: 2000, share: 0.1 },
    ]);
  });
  it("handles an empty project", () => {
    expect(summarizeProject([])).toMatchObject({ count: 0, costCents: 0, firstDateIso: null, lastDateIso: null, categories: [] });
  });
});

describe("checkProjectName", () => {
  const projects = [
    { id: "n26", name: "Noël 2026", archived: false },
    { id: "ete", name: "Été", archived: true },
  ];
  it("refuses a name already used, accents and case aside", () => {
    expect(checkProjectName({ id: null, name: "noel 2026" }, projects)).toBe("Ce nom est déjà utilisé");
    expect(checkProjectName({ id: null, name: "ete" }, projects)).toContain("terminé");
    expect(checkProjectName({ id: null, name: "Noël 2027" }, projects)).toBeNull();
    expect(checkProjectName({ id: "n26", name: "Noël 2026" }, projects)).toBeNull();
  });
});

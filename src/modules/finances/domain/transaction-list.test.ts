import { describe, expect, it } from "vitest";
import { groupByDay, groupByLabel, type ListTransaction, signedAmountCents, summarizeMonth, clearingProgress, withEmptyDays } from "./transaction-list";

let next = 0;
const tx = (overrides: Partial<ListTransaction>): ListTransaction => ({
  id: `t${next++}`,
  dateIso: "2026-11-03",
  dayUnknown: false,
  amountCents: 100,
  type: "EXPENSE",
  status: "CLEARED",
  label: "Boulangerie",
  labelKey: "boulangerie",
  categoryId: "courses",
  ...overrides,
});

describe("groupByDay", () => {
  it("sorts days (most recent first) and puts unknown days last", () => {
    const groups = groupByDay([
      tx({ dateIso: "2026-11-03", amountCents: 380 }),
      tx({ dateIso: "2026-11-30", dayUnknown: true, amountCents: 1000 }),
      tx({ dateIso: "2026-11-10", type: "INCOME", amountCents: 5000 }),
      tx({ dateIso: "2026-11-03", type: "TRANSFER", categoryId: null, amountCents: 9999 }),
    ]);
    expect(groups.map((group) => [group.key, group.items.length, group.netCents])).toEqual([
      ["2026-11-10", 1, 5000],
      ["2026-11-03", 2, -380],
      ["unknown", 1, -1000],
    ]);
    expect(groups.at(-1)?.dateIso).toBeNull();
  });
});

describe("groupByLabel", () => {
  it("groups repeated purchases by label, type and category", () => {
    const groups = groupByLabel([
      tx({ amountCents: 380 }),
      tx({ amountCents: 610, status: "PLANNED" }),
      tx({ label: "Uber eats", labelKey: "uber eats", categoryId: "sorties", amountCents: 2639 }),
      tx({ label: "Boulangerie", categoryId: "sorties", amountCents: 1700 }),
    ]);
    expect(groups.map((group) => [group.label, group.categoryId, group.items.length, group.totalCents, group.plannedCount])).toEqual([
      ["Uber eats", "sorties", 1, 2639, 0],
      ["Boulangerie", "sorties", 1, 1700, 0],
      ["Boulangerie", "courses", 2, 990, 1],
    ]);
  });
});

describe("summarizeMonth / signedAmountCents", () => {
  it("sums incomes and expenses, transfers excluded", () => {
    expect(
      summarizeMonth([
        tx({ type: "INCOME", amountCents: 67120 }),
        tx({ amountCents: 84004 }),
        tx({ amountCents: 1000, status: "PLANNED" }),
        tx({ type: "TRANSFER", amountCents: 8000 }),
      ]),
    ).toEqual({
      income: { clearedCents: 67120, projectedCents: 67120 },
      expense: { clearedCents: 84004, projectedCents: 85004 },
      trend: { clearedCents: -16884, projectedCents: -17884 },
    });
    expect([signedAmountCents(tx({ type: "INCOME" })), signedAmountCents(tx({})), signedAmountCents(tx({ type: "TRANSFER" }))]).toEqual([100, -100, 0]);
  });
});

describe("clearingProgress (« À pointer »)", () => {
  it("sets the planned operations apart, oldest first, and counts the progress", () => {
    const progress = clearingProgress([
      tx({ id: "a", amountCents: 500 }),
      tx({ id: "b", amountCents: 2000, status: "PLANNED", dateIso: "2026-11-28" }),
      tx({ id: "c", type: "INCOME", amountCents: 5000, status: "PLANNED", dateIso: "2026-11-24" }),
      tx({ id: "d", type: "TRANSFER", amountCents: 9000, status: "PLANNED", dateIso: "2026-11-26" }),
      { ...tx({ id: "interest", type: "INCOME", amountCents: 120, status: "PLANNED" }), computed: true },
    ]);
    expect(progress.toClear.map((item) => item.id)).toEqual(["c", "d", "b"]);
    expect(progress.rest.map((item) => item.id)).toEqual(["a", "interest"]);
    expect([progress.clearedCount, progress.totalCount, progress.toClearCents]).toEqual([1, 4, 3000]);
  });

  it("is complete when nothing is planned", () => {
    expect(clearingProgress([tx({}), tx({})])).toMatchObject({ toClear: [], clearedCount: 2, totalCount: 2, toClearCents: 0 });
  });
});

describe("withEmptyDays", () => {
  const groups = groupByDay([
    tx({ dateIso: "2026-12-19" }),
    tx({ dateIso: "2026-12-28", status: "PLANNED" }),
    tx({ dateIso: "2026-12-31", dayUnknown: true }),
  ]);

  it("lists every day up to today, keeps later planned days and « Plusieurs jours » last", () => {
    const keys = withEmptyDays(groups, "2026-12", 31, "2026-12-23").map((group) => group.key);
    expect(keys.slice(0, 3)).toEqual(["2026-12-28", "2026-12-23", "2026-12-22"]);
    expect(keys.at(-2)).toBe("2026-12-01");
    expect(keys.at(-1)).toBe("unknown");
    expect(keys).toHaveLength(25);
  });

  it("gives empty groups for the days without operation and keeps the others untouched", () => {
    const days = withEmptyDays(groups, "2026-12", 31, "2026-12-23");
    expect(days.find((group) => group.key === "2026-12-20")).toEqual({ key: "2026-12-20", dateIso: "2026-12-20", items: [], netCents: 0 });
    expect(days.find((group) => group.key === "2026-12-19")?.items).toHaveLength(1);
  });

  it("lists the whole month when it is over or has not started", () => {
    expect(withEmptyDays([], "2026-11", 30, "2026-12-23")).toHaveLength(30);
    expect(withEmptyDays([], "2027-02", 28, "2026-12-23")).toHaveLength(28);
  });
});

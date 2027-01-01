import { describe, expect, it } from "vitest";
import {
  computeShare,
  groupState,
  isMerchantShared,
  matchingRule,
  setGroupShared,
  setMerchantShared,
  type ShareExpense,
  type ShareGroup,
  type ShareRule,
  sharedNames,
  sinceAfter,
} from "./share";

const groceries: ShareGroup = {
  categoryId: "courses",
  name: "Courses",
  color: "#000000",
  icon: null,
  merchants: [
    { labelKey: "carrefour", label: "Carrefour" },
    { labelKey: "cantine", label: "Cantine" },
  ],
};
const subscriptions: ShareGroup = {
  categoryId: "abos",
  name: "Abonnements",
  color: "#000000",
  icon: null,
  merchants: [
    { labelKey: "spotify", label: "Spotify" },
    { labelKey: "salle de sport", label: "Salle de sport" },
  ],
};
const names = new Map([["courses", "Courses"], ["abos", "Abonnements"]]);

let counter = 0;
const expense = (labelKey: string, categoryId: string, amountCents: number, dateIso = "2026-12-10"): ShareExpense => ({
  id: `t${++counter}`,
  dateIso,
  label: labelKey,
  labelKey,
  categoryId,
  amountCents,
});

describe("ticking", () => {
  it("ticks a whole category, then leaves one merchant out", () => {
    let rules = setGroupShared([], groceries, true, null);
    expect(groupState(rules, groceries)).toBe("all");
    rules = setMerchantShared(rules, "courses", "cantine", false, null);
    expect(groupState(rules, groceries)).toBe("some");
    expect(isMerchantShared(rules, "courses", "carrefour")).toBe(true);
    expect(isMerchantShared(rules, "courses", "cantine")).toBe(false);
    expect(sharedNames(rules, [groceries])).toEqual(["Courses"]);
    expect(setMerchantShared(rules, "courses", "cantine", true, null)).toEqual(setGroupShared([], groceries, true, null));
  });

  it("ticks one merchant of a category, and unticking it leaves nothing behind", () => {
    const rules = setMerchantShared([], "abos", "spotify", true, null);
    expect(groupState(rules, subscriptions)).toBe("some");
    expect(groupState(rules, groceries)).toBe("none");
    expect(sharedNames(rules, [groceries, subscriptions])).toEqual(["Spotify"]);
    expect(setMerchantShared(rules, "abos", "spotify", false, null)).toEqual([]);
  });

  it("unticking a category also drops the choices on its merchants, not the others", () => {
    let rules = setGroupShared([], groceries, true, null);
    rules = setMerchantShared(rules, "courses", "cantine", false, null);
    rules = setMerchantShared(rules, "abos", "spotify", true, null);
    expect(setGroupShared(rules, groceries, false, null)).toEqual([
      { categoryId: null, labelKey: "spotify", shared: true, sinceIso: null },
    ]);
  });

  it("is empty for a category without any merchant until it is ticked", () => {
    const empty = { ...groceries, merchants: [] };
    expect(groupState([], empty)).toBe("none");
    expect(groupState(setGroupShared([], empty, true, null), empty)).toBe("all");
  });
});

describe("matchingRule", () => {
  const rules: ShareRule[] = [
    { categoryId: "courses", labelKey: null, shared: true, sinceIso: "2026-12-03" },
    { categoryId: null, labelKey: "cantine", shared: false, sinceIso: null },
  ];
  it("lets the merchant win over its category and respects the start day", () => {
    expect(matchingRule(expense("nouveau magasin", "courses", 100), rules)).not.toBeNull();
    expect(matchingRule(expense("cantine", "courses", 100), rules)).toBeNull();
    expect(matchingRule(expense("carrefour", "courses", 100, "2026-12-02"), rules)).toBeNull();
    expect(matchingRule(expense("carrefour", "courses", 100, "2026-12-03"), rules)).not.toBeNull();
    expect(matchingRule(expense("carrefour", "autres", 100), rules)).toBeNull();
  });
});

describe("computeShare", () => {
  const rules: ShareRule[] = [
    { categoryId: "courses", labelKey: null, shared: true, sinceIso: null },
    { categoryId: null, labelKey: "spotify", shared: true, sinceIso: null },
  ];
  const expenses = [
    expense("carrefour", "courses", 8420),
    expense("auchan", "courses", 6241),
    expense("spotify", "abos", 1720),
    expense("salle de sport", "abos", 3000),
  ];

  it("adds up half of every shared expense, by category or merchant", () => {
    const result = computeShare(expenses, rules, [], names);
    expect(result.lines.map(({ label, cents, expenses: items }) => [label, cents, items.length])).toEqual([
      ["Courses", 4210 + 3121, 2],
      ["spotify", 860, 1],
    ]);
    expect(result.balanceCents).toBe(8191);
  });

  it("carries over what a partial repayment left, and a credit when too much was paid", () => {
    expect(computeShare(expenses, rules, [{ dueCents: 10000, amountCents: 6000 }], names)).toMatchObject({
      carryCents: 4000,
      openCents: 8191,
      balanceCents: 12191,
    });
    expect(computeShare([], rules, [{ dueCents: 5000, amountCents: 6000 }], names).balanceCents).toBe(-1000);
  });
});

describe("sinceAfter", () => {
  it("is the day after the last repayment", () => {
    expect(sinceAfter(null)).toBeNull();
    expect(sinceAfter("2026-12-31")).toBe("2027-01-01");
  });
});

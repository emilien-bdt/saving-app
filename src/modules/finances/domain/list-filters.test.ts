import { describe, expect, it } from "vitest";
import { accountIdsOfGroup, groupParam, matchesListFilters, parseTransactionFilters, type TransactionFilters } from "./list-filters";

const none: TransactionFilters = { group: null, accountId: null, categoryId: null, projectId: null, status: null, query: null };
const interest = { accountId: "matelas", toAccountId: null, categoryId: null, status: "CLEARED" as const, label: "Intérêts", note: null };

describe("matchesListFilters (computed rows)", () => {
  it("applies the Journal filters like the database query", () => {
    expect(matchesListFilters(interest, none)).toBe(true);
    expect(matchesListFilters(interest, { ...none, accountId: "matelas" })).toBe(true);
    expect(matchesListFilters(interest, { ...none, accountId: "cc" })).toBe(false);
    expect(matchesListFilters(interest, { ...none, categoryId: "courses" })).toBe(false);
    expect(matchesListFilters(interest, { ...none, projectId: "noel" })).toBe(false);
    expect(matchesListFilters(interest, { ...none, status: "PLANNED" })).toBe(false);
    expect(matchesListFilters(interest, { ...none, query: "interet" })).toBe(true);
    expect(matchesListFilters(interest, { ...none, query: "auchan" })).toBe(false);
  });
});

describe("block of accounts (« Mes comptes » cards)", () => {
  const accounts = [
    { id: "cc", type: "CHECKING" as const, parentId: null },
    { id: "matelas", type: "SAVINGS" as const, parentId: null },
    { id: "voiture", type: "SAVINGS" as const, parentId: "cc" },
  ];

  it("reads ?bloc= and lets a single account win", () => {
    expect(parseTransactionFilters({ bloc: "epargne" }).group).toBe("SAVINGS");
    expect(parseTransactionFilters({ bloc: "pockets" }).group).toBe("POCKETS");
    expect(parseTransactionFilters({ bloc: "autre" }).group).toBeNull();
    expect(parseTransactionFilters({ bloc: "courant", compte: "cc" })).toMatchObject({ group: null, accountId: "cc" });
    expect(groupParam("CHECKING")).toBe("courant");
  });

  it("lists the accounts of a block and filters computed rows on them", () => {
    expect(accountIdsOfGroup("POCKETS", accounts)).toEqual(["voiture"]);
    expect(accountIdsOfGroup("SAVINGS", accounts)).toEqual(["matelas"]);
    const savings = { ...none, group: "SAVINGS" as const };
    expect(matchesListFilters(interest, savings, ["matelas"])).toBe(true);
    expect(matchesListFilters(interest, { ...none, group: "POCKETS" }, ["voiture"])).toBe(false);
    expect(matchesListFilters({ ...interest, accountId: "cc", toAccountId: "matelas" }, savings, ["matelas"])).toBe(true);
  });
});

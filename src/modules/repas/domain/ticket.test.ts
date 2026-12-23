import { describe, expect, it } from "vitest";
import { ticketLines } from "./ticket";

const line = (ingredientId: string, checked = false) => ({ ingredientId, checked });
const ids = (rows: { line: { ingredientId: string } }[]) => rows.map((row) => row.line.ingredientId);

describe("ticketLines", () => {
  it("shows what is left to buy, up to the limit", () => {
    expect(ids(ticketLines([line("a"), line("b", true), line("c"), line("d")], new Set(), 2))).toEqual(["a", "c"]);
  });

  it("keeps a line ticked on this page in place, and brings the next one in", () => {
    const rows = ticketLines([line("a"), line("b", true), line("c"), line("d")], new Set(["b"]), 2);
    expect(ids(rows)).toEqual(["a", "b", "c"]);
    expect(rows.map((row) => row.rank)).toEqual([0, 1, 1]);
  });

  it("is empty when everything was already bought", () => {
    expect(ticketLines([line("a", true)], new Set(), 5)).toEqual([]);
  });
});

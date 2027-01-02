import { describe, expect, it } from "vitest";
import { canOpenRecipe } from "./recipe-access";

const viewer = { userId: "me", householdId: "home" };
const recipe = (changes: { authorId?: string; shared?: boolean; householdId?: string; active?: boolean } = {}) => ({
  authorId: changes.authorId ?? "other",
  shared: changes.shared ?? false,
  author: { householdId: changes.householdId ?? "elsewhere", active: changes.active ?? true },
});

describe("canOpenRecipe", () => {
  it("is private to the author and their household by default", () => {
    expect(canOpenRecipe(recipe(), viewer)).toBe(false);
    expect(canOpenRecipe(recipe({ authorId: "me" }), viewer)).toBe(true);
    expect(canOpenRecipe(recipe({ householdId: "home" }), viewer)).toBe(true);
  });

  it("opens to every member once shared, while the author's account is active", () => {
    expect(canOpenRecipe(recipe({ shared: true }), viewer)).toBe(true);
    expect(canOpenRecipe(recipe({ shared: true, active: false }), viewer)).toBe(false);
  });
});

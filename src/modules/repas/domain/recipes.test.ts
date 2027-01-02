import { describe, expect, it } from "vitest";
import {
  countFilters,
  type FilterableRecipe,
  filterRecipes,
  filtersFromSearch,
  filtersToSearch,
  formatMinutes,
  formatRecipeAmount,
  ingredientsOfStep,
  NO_FILTERS,
  parseRecipeIngredient,
  recipeIngredientText,
  type RecipeFilters,
  scaleAmount,
  stepTimerSeconds,
  toDishAmount,
} from "./recipes";

describe("parseRecipeIngredient", () => {
  it.each([
    ["200 g de comté râpé", "Comté râpé", 200, "G"],
    ["1,5 kg pommes de terre", "Pommes de terre", 1500, "G"],
    ["40cl de lait de coco", "Lait de coco", 400, "ML"],
    ["1/2 oignon", "Oignon", 0.5, "PIECE"],
    ["1 ½ citron", "Citron", 1.5, "PIECE"],
    ["2 c. à soupe d'huile d'olive", "Huile d'olive", 2, "TBSP"],
    ["1 cuillère à café de cumin", "Cumin", 1, "TSP"],
    ["2 càs de farine", "Farine", 2, "TBSP"],
    ["une pincée de sel", "Sel", 1, "PINCH"],
    ["un oignon", "Oignon", 1, "PIECE"],
    ["2-3 carottes", "Carottes", 3, "PIECE"],
    ["3 œufs", "Œufs", 3, "PIECE"],
    ["2 gousses d'ail", "Gousses d'ail", 2, "PIECE"],
    ["4 grosses carottes", "Grosses carottes", 4, "PIECE"],
    ["2 cuisses de poulet", "Cuisses de poulet", 2, "PIECE"],
    ["1 litre d’eau", "Eau", 1000, "ML"],
    ["lardons x2", "Lardons", 2, "PIECE"],
    ["beurre : 50 g", "Beurre", 50, "G"],
    ["- sel, poivre", "Sel, poivre", null, "PIECE"],
    ["Unique truc", "Unique truc", null, "PIECE"],
  ] as const)("reads « %s »", (raw, name, amount, unit) => {
    expect(parseRecipeIngredient(raw)).toEqual({ name, amount, unit });
  });

  it("ignores an empty line and a lone number", () => {
    expect(parseRecipeIngredient("  ")).toBeNull();
    expect(parseRecipeIngredient("12")?.amount).toBeNull();
  });

  it("reads its own editable text back", () => {
    for (const raw of ["200 g de comté", "1/2 oignon", "25 cl de lait", "15 ml de rhum", "2 c. à soupe d'huile", "1 c. à café de sel", "3 pincées de sel", "Poivre"]) {
      const parsed = parseRecipeIngredient(raw);
      if (!parsed) throw new Error(raw);
      expect(parseRecipeIngredient(recipeIngredientText(parsed))).toEqual(parsed);
    }
  });
});

describe("amounts", () => {
  it("shows kitchen fractions after scaling", () => {
    expect(formatRecipeAmount(scaleAmount(1, 4, 2), "PIECE")).toBe("×½");
    expect(formatRecipeAmount(scaleAmount(2, 4, 3), "TBSP")).toBe("1½ c. à soupe");
    expect(formatRecipeAmount(scaleAmount(1, 3, 2), "PIECE")).toBe("×⅔");
    expect(formatRecipeAmount(scaleAmount(600, 4, 6), "G")).toBe("900 g");
    expect(formatRecipeAmount(0.05, "PIECE")).toBe("×¼");
    expect(formatRecipeAmount(0.99, "PIECE")).toBe("×1");
    expect(formatRecipeAmount(null, "G")).toBe("");
  });

  it("converts to whole shopping quantities for a meal for 2", () => {
    expect(toDishAmount({ name: "Poulet", amount: 600, unit: "G" }, 4)).toEqual({ amount: 300, unit: "G" });
    expect(toDishAmount({ name: "Oignon", amount: 1, unit: "PIECE" }, 4)).toEqual({ amount: 1, unit: "PIECE" });
    expect(toDishAmount({ name: "Huile", amount: 2, unit: "TBSP" }, 4)).toEqual({ amount: 15, unit: "ML" });
    expect(toDishAmount({ name: "Sel", amount: 1, unit: "PINCH" }, 4).amount).toBeNull();
    expect(toDishAmount({ name: "Poivre", amount: null, unit: "PIECE" }, 4).amount).toBeNull();
  });

  it("formats durations", () => {
    expect([20, 60, 75, 65].map(formatMinutes)).toEqual(["20 min", "1 h", "1 h 15", "1 h 05"]);
  });
});

describe("cooking mode", () => {
  it.each([
    ["Laisser mijoter 20 min.", 1200],
    ["Cuire 1 h 30 à 180 °C", 5400],
    ["Enfourner 10 à 12 minutes", 600],
    ["Mixer 30 secondes puis reposer 5 min", 30],
    ["Ajouter 2 steaks et 3 oignons", null],
    ["Couper en 4", null],
  ])("finds the timer of « %s »", (step, seconds) => {
    expect(stepTimerSeconds(step)).toBe(seconds);
  });

  it("lists the ingredients of a step", () => {
    const items = ["Blanc de poulet", "Lait de coco", "Oignons", "Pâte de curry", "Lait"].map((name) => ({ name }));
    expect(ingredientsOfStep("Verser le lait de coco et l'oignon", items).map((item) => item.name)).toEqual(["Lait de coco", "Oignons", "Lait"]);
    expect(ingredientsOfStep("Ajouter le poulet coupé en dés", items).map((item) => item.name)).toEqual(["Blanc de poulet"]);
  });
});

describe("filters", () => {
  const recipe = (title: string, changes: Partial<FilterableRecipe> = {}): FilterableRecipe => ({
    title,
    authorName: "Camille",
    ingredientNames: [],
    mine: false,
    favorite: false,
    type: "MAIN",
    difficulty: "EASY",
    diets: [],
    totalMinutes: 30,
    createdAt: "2027-01-01T00:00:00.000Z",
    ...changes,
  });
  const recipes = [
    recipe("Curry", { ingredientNames: ["Lait de coco"], mine: true, totalMinutes: 45, createdAt: "2027-01-03T00:00:00.000Z" }),
    recipe("Crème brûlée", { type: "DESSERT", favorite: true, diets: ["vegetarian", "glutenFree"], totalMinutes: null }),
    recipe("Soupe", { type: "STARTER", diets: ["vegetarian"], totalMinutes: 20, createdAt: "2027-01-02T00:00:00.000Z" }),
  ];
  const titles = (filters: Partial<RecipeFilters>) => filterRecipes(recipes, { ...NO_FILTERS, ...filters }).map((item) => item.title);

  it("searches titles and ingredients, accents ignored", () => {
    expect(titles({ query: "creme" })).toEqual(["Crème brûlée"]);
    expect(titles({ query: "coco lait" })).toEqual(["Curry"]);
  });

  it("combines filters and leaves out unknown durations", () => {
    expect(titles({ owner: "favorites" })).toEqual(["Crème brûlée"]);
    expect(titles({ owner: "mine" })).toEqual(["Curry"]);
    expect(titles({ types: ["DESSERT", "STARTER"], diets: ["vegetarian"] })).toEqual(["Soupe", "Crème brûlée"]);
    expect(titles({ maxMinutes: 45 })).toEqual(["Curry", "Soupe"]);
    expect(titles({ sort: "fast" })).toEqual(["Soupe", "Curry", "Crème brûlée"]);
  });

  it("round-trips through the address and drops unknown values", () => {
    const filters: RecipeFilters = { query: "tarte", owner: "mine", types: ["MAIN", "DESSERT"], maxMinutes: 45, difficulties: ["HARD"], diets: ["glutenFree"], sort: "name" };
    expect(filtersFromSearch(new URLSearchParams(filtersToSearch(filters)))).toEqual(filters);
    expect(countFilters(filters)).toBe(6);
    expect(filtersFromSearch(new URLSearchParams("type=FOO&temps=7&voir=x"))).toEqual(NO_FILTERS);
  });
});

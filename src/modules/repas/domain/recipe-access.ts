// Who can open a recipe. The database filter (data/recipes.ts visibleTo) says the same thing.

export type RecipeAccess = { authorId: string; shared: boolean; author: { householdId: string; active: boolean } };
export type RecipeViewer = { userId: string; householdId: string };

/** The author, their current household, and every member once the recipe is shared. */
export function canOpenRecipe(recipe: RecipeAccess, viewer: RecipeViewer): boolean {
  return recipe.authorId === viewer.userId || recipe.author.householdId === viewer.householdId || (recipe.shared && recipe.author.active);
}

/** Shape of a public link's secret (32 random bytes, base64url). */
export function isPublicToken(token: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}

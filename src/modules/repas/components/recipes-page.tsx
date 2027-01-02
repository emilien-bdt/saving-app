import { requireSession } from "@/shared/auth/server";
import { ios } from "@/shared/ui/ios";
import { getRecipeItems } from "../data/recipes";
import { RecipesBoard } from "./recipes-board";

/** /repas/recettes: every recipe the person can open. */
export async function RecipesPage() {
  await requireSession();
  return (
    <main className={ios.pageWide}>
      <RecipesBoard recipes={await getRecipeItems()} />
    </main>
  );
}

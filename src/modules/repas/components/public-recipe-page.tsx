import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getPublicRecipe } from "../data/recipes";
import { isPublicToken } from "../domain/recipe-access";
import { RecipeView } from "./recipe-view";
import "./kitchen.css";

const load = cache(async (token: string) => (isPublicToken(token) ? getPublicRecipe(token) : null));

/** Title and photo of the preview shown by messaging apps; never indexed by search engines. */
export async function publicRecipeMetadata(token: string): Promise<Metadata> {
  const recipe = await load(token);
  const base: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };
  if (!recipe) return { ...base, title: "Recette – Save" };
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "localhost";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "https";
  const description = `Une recette de ${recipe.authorName}`;
  return {
    ...base,
    title: `${recipe.title} – Save`,
    description,
    openGraph: { title: recipe.title, description, images: recipe.photoUrl ? [`${protocol}://${host}${recipe.photoUrl}`] : [] },
  };
}

/** /recette/<secret>: a recipe read without an account, through its public link. */
export async function PublicRecipePage({ token }: { token: string }) {
  const recipe = await load(token);
  if (!recipe) notFound();
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-10">
      <span data-kitchen hidden />
      <RecipeView recipe={recipe} byline={`Une recette de ${recipe.authorName}`} />
      <p className="pt-4 text-center text-[13px] text-muted-foreground">Partagée depuis Save</p>
    </main>
  );
}

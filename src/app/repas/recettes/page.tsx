import type { Metadata } from "next";
import { RecipesPage } from "@/modules/repas/components/recipes-page";

export const metadata: Metadata = { title: "Recettes – Save" };

export default function Page() {
  return <RecipesPage />;
}

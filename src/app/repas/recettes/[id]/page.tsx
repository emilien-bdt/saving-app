import type { Metadata } from "next";
import { RecipePage } from "@/modules/repas/components/recipe-page";

export const metadata: Metadata = { title: "Recette – Save" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <RecipePage id={(await params).id} />;
}

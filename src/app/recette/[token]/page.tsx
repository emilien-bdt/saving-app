import type { Metadata, Viewport } from "next";
import { PublicRecipePage, publicRecipeMetadata } from "@/modules/repas/components/public-recipe-page";

type Props = { params: Promise<{ token: string }> };

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f1e6" },
    { media: "(prefers-color-scheme: dark)", color: "#222927" },
  ],
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return publicRecipeMetadata((await params).token);
}

export default async function Page({ params }: Props) {
  return <PublicRecipePage token={(await params).token} />;
}

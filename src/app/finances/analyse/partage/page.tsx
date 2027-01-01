import type { Metadata } from "next";
import { SharePage } from "@/modules/finances/components/share/share-page";

export const metadata: Metadata = { title: "Dépenses partagées – Save" };

export default function Page() {
  return <SharePage />;
}

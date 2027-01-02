import type { Metadata } from "next";
import { ShareChoicesPage } from "@/modules/finances/components/share/share-choices-page";

export const metadata: Metadata = { title: "À partager – Save" };

export default function Page() {
  return <ShareChoicesPage />;
}

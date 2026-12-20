import type { Metadata } from "next";
import { TodoViewPage } from "@/modules/todo/components/view-page";

export const metadata: Metadata = { title: "Rechercher – To do – Save" };

export default async function Page({ searchParams }: PageProps<"/todo/recherche">) {
  const q = (await searchParams).q;
  const query = (typeof q === "string" ? q : "").trim().slice(0, 100);
  return <TodoViewPage view={{ kind: "search", query }} searchParams={searchParams} />;
}

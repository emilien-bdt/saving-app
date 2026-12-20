import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TodoViewPage } from "@/modules/todo/components/view-page";
import { isListId } from "@/modules/todo/domain/view-route";

export const metadata: Metadata = { title: "Liste – To do – Save" };

export default async function Page({ params, searchParams }: PageProps<"/todo/liste/[id]">) {
  const { id } = await params;
  if (!isListId(id)) notFound();
  return <TodoViewPage view={{ kind: "list", id }} searchParams={searchParams} />;
}

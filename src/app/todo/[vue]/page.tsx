import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TodoViewPage } from "@/modules/todo/components/view-page";
import { smartListFromSlug } from "@/modules/todo/domain/view-route";
import { SMART_LISTS } from "@/modules/todo/domain/views";

export async function generateMetadata({ params }: PageProps<"/todo/[vue]">): Promise<Metadata> {
  const id = smartListFromSlug((await params).vue);
  return { title: `${SMART_LISTS.find((list) => list.id === id)?.label ?? "To do"} – To do – Save` };
}

export default async function Page({ params, searchParams }: PageProps<"/todo/[vue]">) {
  const id = smartListFromSlug((await params).vue);
  if (!id) notFound();
  return <TodoViewPage view={{ kind: "smart", id }} searchParams={searchParams} />;
}

import type { Metadata } from "next";
import { TodoViewPage } from "@/modules/todo/components/view-page";

export const metadata: Metadata = { title: "To do – Save" };

/** Phone: the lists; computer: lists + Ma journée. */
export default function Page({ searchParams }: PageProps<"/todo">) {
  return <TodoViewPage view={{ kind: "smart", id: "my-day" }} searchParams={searchParams} />;
}

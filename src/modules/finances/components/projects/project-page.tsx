import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/shared/auth/server";
import { todayIso } from "@/shared/lib/today";
import { ios } from "@/shared/ui/ios";
import { getTransactionFormOptions } from "../../data/form-options";
import { getProject } from "../../data/projects";
import { ProjectView } from "./project-view";

/** One project: its cost, its categories, all its operations. */
export async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireSession();
  const [found, options] = await Promise.all([getProject((await params).id), getTransactionFormOptions()]);
  if (!found) notFound();
  return (
    <main className={`${ios.page} space-y-4`}>
      <Link href="/finances/projets" className="-ml-1.5 inline-flex h-9 items-center gap-0.5 rounded-lg pr-2 text-[15px] font-medium text-primary active:opacity-60">
        <ChevronLeft className="size-5" aria-hidden />
        Projets
      </Link>
      <ProjectView project={found.project} transactions={found.transactions} options={options} today={todayIso()} />
    </main>
  );
}

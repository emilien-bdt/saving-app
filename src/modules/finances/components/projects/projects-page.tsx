import Link from "next/link";
import { requireSession } from "@/shared/auth/server";
import { formatCents } from "@/shared/lib/money";
import { ios } from "@/shared/ui/ios";
import { getTransactionFormOptions } from "../../data/form-options";
import { listProjects, type ProjectWithSummary } from "../../data/projects";
import type { CategoryOption } from "../../view-models";
import { CategoryIcon } from "../category-icon";
import { formatPeriod } from "../format";
import { NewProjectButton } from "./new-project-button";

function ProjectCard({ project, categories }: { project: ProjectWithSummary; categories: ReadonlyMap<string, CategoryOption> }) {
  const { summary } = project;
  return (
    <li className="min-w-0">
      <Link href={`/finances/projets/${project.id}`} className="block h-full rounded-2xl bg-card p-4 active:opacity-70">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-white" style={{ backgroundColor: project.color }}>
            <CategoryIcon icon={project.icon} className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[16px] font-bold">{project.name}</span>
            <span className="block truncate text-xs text-muted-foreground">
              {summary.firstDateIso && summary.lastDateIso
                ? `${formatPeriod(summary.firstDateIso, summary.lastDateIso)} · ${summary.count} opération${summary.count > 1 ? "s" : ""}`
                : "Aucune opération"}
            </span>
          </span>
          <span className="shrink-0 text-[17px] font-bold tabular-nums">{formatCents(summary.costCents)}</span>
        </div>
        {summary.categories.length > 0 ? (
          <>
            <div className="mt-3 flex h-2.5 gap-0.5 overflow-hidden rounded-[3px]" aria-hidden>
              {summary.categories.map((line) => (
                <span key={line.categoryId} style={{ backgroundColor: categories.get(line.categoryId)?.color, flexGrow: line.cents, minWidth: 3 }} />
              ))}
            </div>
            <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {summary.categories.slice(0, 3).map((line) => (
                <li key={line.categoryId} className="inline-flex items-center gap-1.5">
                  <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: categories.get(line.categoryId)?.color }} aria-hidden />
                  {categories.get(line.categoryId)?.name.split(",")[0]} <span className="tabular-nums">{formatCents(line.cents)}</span>
                </li>
              ))}
              {summary.categories.length > 3 ? <li>+ {summary.categories.length - 3}</li> : null}
            </ul>
          </>
        ) : null}
      </Link>
    </li>
  );
}

/** « Projets »: what each occasion cost (Noël, holidays, works), all months together. */
export async function ProjectsPage() {
  await requireSession();
  const [projects, options] = await Promise.all([listProjects(), getTransactionFormOptions()]);
  const categories = new Map(options.categories.map((category) => [category.id, category]));
  const active = projects.filter((project) => !project.archived);
  const finished = projects.filter((project) => project.archived);

  return (
    <main className={`${ios.page} space-y-4`}>
      <div className="flex items-center justify-between gap-3 px-1">
        <h1 className="text-[17px] font-bold">Projets</h1>
        {projects.length > 0 ? <NewProjectButton /> : null}
      </div>
      {projects.length === 0 ? (
        <div className={`${ios.empty} space-y-4`}>
          <p>
            Un projet réunit les dépenses d&apos;une même occasion, comme Noël ou des vacances, quels que soient leur catégorie et leur mois. Tu vois
            ce qu&apos;elle a coûté en tout, et en cadeaux, courses ou trajets.
          </p>
          <NewProjectButton />
        </div>
      ) : null}
      {active.length > 0 ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {active.map((project) => (
            <ProjectCard key={project.id} project={project} categories={categories} />
          ))}
        </ul>
      ) : null}
      {finished.length > 0 ? (
        <section>
          <h2 className="cockpit-caption mb-2 px-1">Terminés</h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {finished.map((project) => (
              <ProjectCard key={project.id} project={project} categories={categories} />
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}

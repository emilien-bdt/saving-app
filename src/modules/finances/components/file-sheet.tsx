"use client";

import { useState, useTransition } from "react";
import { Sheet } from "@/shared/ui/sheet";
import { assignCategory, assignProject } from "../actions/transactions";
import type { TransactionFormOptions, TransactionItem } from "../view-models";
import { CategoryChips, ProjectChips } from "./choice-chips";

type Props = {
  items: TransactionItem[];
  options: TransactionFormOptions;
  onClose: () => void;
  /** « 3 opérations rangées dans Noël 2026 », with what it takes to go back. */
  onDone: (message: string, undo: () => Promise<string | null>) => void;
};

/** Operations by the value they had before (to put them back). */
function groupIds(items: readonly TransactionItem[], valueOf: (item: TransactionItem) => string | null): Map<string | null, string[]> {
  const groups = new Map<string | null, string[]>();
  for (const item of items) groups.set(valueOf(item), [...(groups.get(valueOf(item)) ?? []), item.id]);
  return groups;
}

/** « Ranger »: one touch files the selected operations in a project, or changes their category. */
export function FileSheet({ items, options, onClose, onDone }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const ids = items.map((item) => item.id);
  const many = items.length > 1;
  const count = `${items.length} opération${many ? "s" : ""}`;
  const agreed = many ? "s" : "";
  const kind = items.every((item) => item.type === "EXPENSE") ? "EXPENSE" : items.every((item) => item.type === "INCOME") ? "INCOME" : null;
  const sameProject = items.every((item) => item.projectId === items[0]?.projectId) ? (items[0]?.projectId ?? null) : null;
  const sameCategory = items.every((item) => item.categoryId === items[0]?.categoryId) ? (items[0]?.categoryId ?? null) : null;

  const toProject = (projectId: string | null) =>
    startTransition(async () => {
      const result = await assignProject(ids, projectId);
      if (!result.ok) return setError(result.error);
      const name = options.projects.find((project) => project.id === projectId)?.name;
      onDone(projectId === null ? `${count} sans projet` : `${count} rangée${agreed} dans ${name ?? "le projet"}`, async () => {
        for (const [previous, group] of groupIds(items, (item) => item.projectId ?? null)) {
          const undone = await assignProject(group, previous);
          if (!undone.ok) return undone.error;
        }
        return null;
      });
    });

  const toCategory = (categoryId: string) =>
    startTransition(async () => {
      const result = await assignCategory(ids, categoryId);
      if (!result.ok) return setError(result.error);
      const name = options.categories.find((category) => category.id === categoryId)?.name.split(",")[0];
      onDone(`${count} passée${agreed} en ${name ?? "nouvelle catégorie"}`, async () => {
        for (const [previous, group] of groupIds(items, (item) => item.categoryId)) {
          if (previous === null) continue;
          const undone = await assignCategory(group, previous);
          if (!undone.ok) return undone.error;
        }
        return null;
      });
    });

  return (
    <Sheet title={`Ranger ${count}`} onClose={onClose}>
      <div className={`grid gap-5 ${pending ? "pointer-events-none opacity-60" : ""}`}>
        <section>
          <h3 className="mb-1.5 px-1 text-[13px] font-medium text-muted-foreground">Dans un projet</h3>
          <ProjectChips projects={options.projects} value={sameProject} onChange={toProject} />
          {sameProject === null && items.some((item) => item.projectId) ? (
            <button type="button" onClick={() => toProject(null)} className="mt-2 px-1 py-1 text-[14px] font-medium text-primary">
              Retirer de leur projet
            </button>
          ) : null}
        </section>
        <section>
          <h3 className="mb-1.5 px-1 text-[13px] font-medium text-muted-foreground">Changer la catégorie</h3>
          {kind ? (
            <CategoryChips categories={options.categories} kind={kind} value={sameCategory} onChange={toCategory} />
          ) : (
            <p className="px-1 text-[14px] text-muted-foreground">Sélectionne seulement des dépenses, ou seulement des revenus.</p>
          )}
        </section>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </Sheet>
  );
}

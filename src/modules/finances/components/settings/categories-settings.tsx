"use client";

import { ChevronDown, ChevronUp, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/shared/ui/button";
import { moveCategory } from "../../actions/categories";
import type { CategoryKind } from "../../domain/types";
import type { CategorySettingsItem } from "../../view-models";
import { CategoryIcon } from "../category-icon";
import { CategoryEditor } from "./category-editor";

const KIND_TITLES: { kind: CategoryKind; title: string }[] = [
  { kind: "EXPENSE", title: "Dépenses" },
  { kind: "INCOME", title: "Revenus" },
];

/** Paramètres › Catégories: add / edit / archive / reorder, subcategories under their category. */
export function CategoriesSettings({ categories }: { categories: CategorySettingsItem[] }) {
  const [editor, setEditor] = useState<{ category: CategorySettingsItem | null; key: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const open = (category: CategorySettingsItem | null) => setEditor((current) => ({ category, key: (current?.key ?? 0) + 1 }));
  const move = (id: string, direction: -1 | 1) =>
    startTransition(async () => {
      const result = await moveCategory(id, direction);
      setError(result.ok ? null : result.error);
    });

  const active = categories.filter((category) => !category.archived);
  const archived = categories.filter((category) => category.archived);

  const row = (category: CategorySettingsItem, siblings: CategorySettingsItem[] | null) => {
    const index = siblings?.indexOf(category) ?? -1;
    const child = category.parentId !== null && siblings !== null;
    return (
      <div className={`flex items-center gap-2 py-1 ${child ? "pl-9" : ""}`}>
        <button type="button" onClick={() => open(category)} className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-lg text-left hover:bg-muted/60 active:opacity-60">
          <span
            className={`inline-flex shrink-0 items-center justify-center rounded-full text-white ${child ? "size-6" : "size-7"}`}
            style={{ backgroundColor: category.color }}
          >
            <CategoryIcon icon={category.icon} className={child ? "size-3" : "size-3.5"} />
          </span>
          <span className={`truncate ${child ? "text-[15px]" : ""}`}>{category.name}</span>
          {siblings === null && category.parentName ? <span className="truncate text-sm text-muted-foreground">· {category.parentName}</span> : null}
        </button>
        {siblings && siblings.length > 1 ? (
          <span className="flex shrink-0">
            <Button type="button" variant="ghost" size="icon-sm" aria-label={`Monter ${category.name}`} disabled={pending || index === 0} onClick={() => move(category.id, -1)}>
              <ChevronUp aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Descendre ${category.name}`}
              disabled={pending || index === siblings.length - 1}
              onClick={() => move(category.id, 1)}
            >
              <ChevronDown aria-hidden />
            </Button>
          </span>
        ) : null}
      </div>
    );
  };

  return (
    <section className="rounded-2xl bg-card p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-[17px] font-semibold">Catégories</h2>
        <Button type="button" variant="outline" size="sm" onClick={() => open(null)}>
          <Plus aria-hidden />
          Ajouter
        </Button>
      </div>
      {error ? (
        <p role="alert" className="mb-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="space-y-4">
        {KIND_TITLES.map(({ kind, title }) => {
          const tops = active.filter((category) => category.kind === kind && !category.parentId);
          return (
            <div key={kind}>
              <h3 className="mt-1 text-[13px] font-medium tracking-wide text-muted-foreground uppercase">{title}</h3>
              <ul className="divide-y divide-border">
                {tops.map((category) => {
                  const children = active.filter((child) => child.parentId === category.id);
                  return (
                    <li key={category.id}>
                      {row(category, tops)}
                      {children.map((child) => (
                        <div key={child.id}>{row(child, children)}</div>
                      ))}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
        {archived.length > 0 ? (
          <details>
            <summary className="cursor-pointer text-sm text-muted-foreground">Archivées ({archived.length})</summary>
            <ul className="divide-y divide-border opacity-70">
              {archived.map((category) => (
                <li key={category.id}>{row(category, null)}</li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>
      {editor ? <CategoryEditor key={editor.key} category={editor.category} categories={categories} onClose={() => setEditor(null)} /> : null}
    </section>
  );
}

"use client";

import { SlidersHorizontal, Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { TransactionFilters as Filters } from "../domain/list-filters";
import { statusParam } from "../domain/list-filters";
import type { AccountOption, CategoryOption, ProjectOption } from "../view-models";

const selectClass = "h-9 min-w-0 flex-1 rounded-[10px] bg-card px-2 text-[15px] outline-none sm:basis-36";

type Props = { filters: Filters; accounts: AccountOption[]; categories: CategoryOption[]; projects: ProjectOption[] };

export function TransactionFilters({ filters, accounts, categories, projects }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(filters.query ?? "");
  const [showFilters, setShowFilters] = useState(false);

  const update = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams);
    for (const [name, value] of Object.entries(changes)) {
      if (value) params.set(name, value);
      else params.delete(name);
    }
    router.replace(`${pathname}?${params}`, { scroll: false });
  };

  // Search as you type, without one navigation per keystroke.
  useEffect(() => {
    if (query.trim() === (filters.query ?? "")) return;
    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams);
      if (query.trim()) params.set("q", query.trim());
      else params.delete("q");
      router.replace(`${pathname}?${params}`, { scroll: false });
    }, 300);
    return () => clearTimeout(timer);
  }, [query, filters.query, pathname, router, searchParams]);

  const topCategories = categories.filter((category) => !category.parentId);
  const childrenOf = (id: string) => categories.filter((category) => category.parentId === id);
  const active = Boolean(filters.accountId || filters.categoryId || filters.projectId || filters.status || filters.query);

  const activeSelects = [filters.accountId, filters.categoryId, filters.projectId, filters.status].filter(Boolean).length;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="relative min-w-0 flex-1">
        <span className="sr-only">Rechercher</span>
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Rechercher un libellé"
          className="h-9 w-full rounded-[10px] bg-card pr-2 pl-8 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring/60 sm:text-[15px]"
        />
      </label>
      <button
        type="button"
        onClick={() => setShowFilters((value) => !value)}
        aria-expanded={showFilters}
        className="inline-flex h-9 items-center gap-1 rounded-full bg-card px-3.5 text-[15px] sm:hidden"
      >
        <SlidersHorizontal className="size-4" aria-hidden />
        Filtres{activeSelects > 0 ? ` (${activeSelects})` : ""}
      </button>
      <div className={`${showFilters ? "grid" : "hidden"} order-last w-full grid-cols-2 gap-2 sm:flex`}>
      <select
        aria-label="Compte"
        className={selectClass}
        value={filters.accountId ?? ""}
        onChange={(event) => update({ compte: event.target.value || null })}
      >
        <option value="">Tous les comptes</option>
        {accounts.map((account) => (
          <option key={account.id} value={account.id}>
            {account.displayName}
            {account.archived ? " (archivé)" : ""}
          </option>
        ))}
      </select>
      <select
        aria-label="Catégorie"
        className={selectClass}
        value={filters.categoryId ?? ""}
        onChange={(event) => update({ categorie: event.target.value || null })}
      >
        <option value="">Toutes les catégories</option>
        {topCategories.map((category) =>
          category.hasChildren ? (
            <optgroup key={category.id} label={category.name}>
              <option value={category.id}>{category.name} (tout)</option>
              {childrenOf(category.id).map((child) => (
                <option key={child.id} value={child.id}>
                  {child.name}
                  {child.archived ? " (archivée)" : ""}
                </option>
              ))}
            </optgroup>
          ) : (
            <option key={category.id} value={category.id}>
              {category.name}
              {category.archived ? " (archivée)" : ""}
            </option>
          ),
        )}
      </select>
      {projects.length > 0 ? (
        <select
          aria-label="Projet"
          className={selectClass}
          value={filters.projectId ?? ""}
          onChange={(event) => update({ projet: event.target.value || null })}
        >
          <option value="">Tous les projets</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
              {project.archived ? " (terminé)" : ""}
            </option>
          ))}
        </select>
      ) : null}
      <select
        aria-label="Statut"
        className={selectClass}
        value={filters.status ? statusParam(filters.status) : ""}
        onChange={(event) => update({ statut: event.target.value || null })}
      >
        <option value="">Toutes</option>
        <option value="prevue">Prévues</option>
        <option value="pointee">Pointées</option>
      </select>
      </div>
      {active ? (
        <button
          type="button"
          onClick={() => {
            setQuery("");
            update({ compte: null, categorie: null, projet: null, statut: null, q: null });
          }}
          className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-[15px] text-primary hover:bg-muted"
        >
          <X className="size-4" aria-hidden />
          Effacer
        </button>
      ) : null}
    </div>
  );
}

"use client";

import { ChefHat, Clock, Search, SlidersHorizontal, Users, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import { Sheet } from "@/shared/ui/sheet";
import {
  countFilters,
  DIETS,
  DIFFICULTIES,
  filterRecipes,
  filtersFromSearch,
  filtersToSearch,
  formatMinutes,
  NO_FILTERS,
  OWNERS,
  RECIPE_TYPES,
  type RecipeFilters,
  SORTS,
  TIME_LIMITS,
} from "../domain/recipes";
import type { RecipeItem } from "../view-models";
import { FavoriteButton } from "./favorite-button";
import { dishHue } from "./labels";
import { look } from "./look";
import { RecipeEditor } from "./recipe-editor";
import { RecipeImage } from "./recipe-image";

const toggle = <T,>(list: readonly T[], item: T): T[] => (list.includes(item) ? list.filter((other) => other !== item) : [...list, item]);

/** Search, filters (kept in the address: « retour » finds the same list) and recipe cards. */
export function RecipesBoard({ recipes }: { recipes: readonly RecipeItem[] }) {
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState<RecipeFilters>(() => filtersFromSearch(searchParams));
  const [filtering, setFiltering] = useState(false);
  const [creating, setCreating] = useState(false);
  const set = (changes: Partial<RecipeFilters>) => setFilters((current) => ({ ...current, ...changes }));

  const search = filtersToSearch(filters);
  useEffect(() => {
    // Not at each keystroke: Safari limits how often the address can change.
    const timer = window.setTimeout(() => {
      if (window.location.search.slice(1) !== search) window.history.replaceState(null, "", search ? `?${search}` : window.location.pathname);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const shown = filterRecipes(recipes, filters);
  const active = countFilters(filters);
  const clear = () => setFilters({ ...NO_FILTERS, sort: filters.sort });

  if (recipes.length === 0) {
    return (
      <div className={`${look.empty} flex flex-col items-center gap-3 p-8 text-center`}>
        <ChefHat className="size-10" aria-hidden />
        <p className="text-[17px] text-foreground">Aucune recette pour l&apos;instant</p>
        <p className="text-[15px]">Écris la tienne, ou retrouve ici celles que les autres partagent.</p>
        <button type="button" onClick={() => setCreating(true)} className={look.btn}>
          Créer une recette
        </button>
        {creating ? <RecipeEditor recipe={null} onClose={() => setCreating(false)} /> : null}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:flex md:items-center">
        <label className="relative block md:w-96">
          <span className="sr-only">Rechercher une recette</span>
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={filters.query}
            onChange={(event) => set({ query: event.target.value })}
            placeholder="Une recette, un ingrédient…"
            enterKeyHint="search"
            className={`${look.field} pl-10!`}
          />
        </label>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] sm:mx-0 sm:px-0" role="group" aria-label="Filtres">
          <button type="button" onClick={() => setFiltering(true)} className={`${look.chip} ${active > 0 ? "border-primary!" : ""}`}>
            <SlidersHorizontal className="size-4" aria-hidden />
            Filtres{active > 0 ? ` · ${active}` : ""}
          </button>
          {OWNERS.map((owner) => (
            <button key={owner.id} type="button" aria-pressed={filters.owner === owner.id} onClick={() => set({ owner: owner.id })} className={look.chip}>
              {owner.label}
            </button>
          ))}
          {active > 0 ? (
            <button type="button" onClick={clear} className={look.chip}>
              <X className="size-4" aria-hidden />
              Effacer
            </button>
          ) : null}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className={`${look.empty} flex flex-col items-center gap-3 p-8 text-center`}>
          <p className="text-[17px] text-foreground">
            {filters.owner === "favorites" && active === 1 && !filters.query ? "Touche le cœur d'une recette pour la retrouver ici" : "Aucune recette ne correspond"}
          </p>
          <button type="button" onClick={() => setFilters(NO_FILTERS)} className={`${look.btn} ${look.btnPlain}`}>
            Voir toutes les recettes
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4 2xl:grid-cols-5">
          {shown.map((recipe) => (
            <li key={recipe.id} style={{ "--hue": dishHue(recipe.id) } as CSSProperties} className="kitchen-blob relative flex flex-col overflow-hidden">
              <Link href={`/repas/recettes/${recipe.id}`} className="flex flex-1 flex-col active:opacity-70">
                <RecipeImage src={recipe.photoUrl} type={recipe.type} title={recipe.title} className="aspect-[4/3] w-full" />
                <span className="flex flex-1 flex-col gap-1 p-3">
                  <span className={`${look.mealTitle} line-clamp-2`}>{recipe.title}</span>
                  <span className="flex flex-wrap items-center gap-x-3 text-[13px] text-muted-foreground">
                    {recipe.totalMinutes ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3.5" aria-hidden />
                        {formatMinutes(recipe.totalMinutes)}
                      </span>
                    ) : null}
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3.5" aria-hidden />
                      {recipe.servings} pers.
                    </span>
                  </span>
                  <span className="truncate text-[13px] text-muted-foreground">
                    {recipe.mine ? (recipe.shared ? "Ta recette · partagée" : "Ta recette") : `par ${recipe.authorName}`}
                  </span>
                </span>
              </Link>
              <FavoriteButton recipeId={recipe.id} title={recipe.title} favorite={recipe.favorite} className="absolute! top-2 right-2" />
            </li>
          ))}
        </ul>
      )}

      {filtering ? <FilterSheet filters={filters} set={set} clear={clear} count={shown.length} onClose={() => setFiltering(false)} /> : null}
    </div>
  );
}

type FilterSheetProps = { filters: RecipeFilters; set: (changes: Partial<RecipeFilters>) => void; clear: () => void; count: number; onClose: () => void };

function FilterSheet({ filters, set, clear, count, onClose }: FilterSheetProps) {
  const chip = (key: string, label: string, pressed: boolean, onClick: () => void) => (
    <button key={key} type="button" aria-pressed={pressed} onClick={onClick} className={look.chip}>
      {label}
    </button>
  );
  const group = (title: string, chips: ReactNode) => (
    <section className="grid gap-2">
      <h3>{title}</h3>
      <div className="flex flex-wrap gap-2">{chips}</div>
    </section>
  );
  return (
    <Sheet
      title="Filtrer"
      onClose={onClose}
      headerAside={
        countFilters(filters) > 0 ? (
          <button type="button" onClick={clear} className="h-8 px-2 text-[15px] text-primary active:opacity-60">
            Tout effacer
          </button>
        ) : null
      }
    >
      <div className="grid gap-5">
        {group("Recettes", OWNERS.map((item) => chip(item.id, item.label, filters.owner === item.id, () => set({ owner: item.id }))))}
        {group("Type", RECIPE_TYPES.map((item) => chip(item.id, item.label, filters.types.includes(item.id), () => set({ types: toggle(filters.types, item.id) }))))}
        {group(
          "Temps total",
          TIME_LIMITS.map((limit) =>
            chip(String(limit), `${formatMinutes(limit)} maximum`, filters.maxMinutes === limit, () => set({ maxMinutes: filters.maxMinutes === limit ? null : limit })),
          ),
        )}
        {group(
          "Difficulté",
          DIFFICULTIES.map((item) => chip(item.id, item.label, filters.difficulties.includes(item.id), () => set({ difficulties: toggle(filters.difficulties, item.id) }))),
        )}
        {group("Régime", DIETS.map((item) => chip(item.id, item.label, filters.diets.includes(item.id), () => set({ diets: toggle(filters.diets, item.id) }))))}
        {group("Trier par", SORTS.map((item) => chip(item.id, item.label, filters.sort === item.id, () => set({ sort: item.id }))))}
        <div className="kitchen-sheet-bar">
          <button type="button" onClick={onClose} className={`${look.btn} h-12! w-full`}>
            {count === 0 ? "Aucune recette" : `Voir ${count} recette${count > 1 ? "s" : ""}`}
          </button>
        </div>
      </div>
    </Sheet>
  );
}

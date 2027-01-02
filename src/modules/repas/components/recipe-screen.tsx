"use client";

import { CalendarPlus, ChevronLeft, Pencil, Share2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteRecipe } from "../actions/recipes";
import type { PlannedSlot, RecipeDetail } from "../view-models";
import { FavoriteButton } from "./favorite-button";
import { look } from "./look";
import { PlanSheet } from "./plan-sheet";
import { RecipeEditor } from "./recipe-editor";
import { RecipeShareSheet } from "./recipe-share-sheet";
import { RecipeView } from "./recipe-view";

/** A recipe in the app: reading, ♥, menu, and for its author editing, sharing and deleting. */
export function RecipeScreen({ recipe, planned }: { recipe: RecipeDetail; planned: readonly PlannedSlot[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<"edit" | "share" | "plan" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const close = () => setOpen(null);

  // Back to the list with its filters and scroll, or to the menu the recipe was opened from.
  const goBack = () => (window.history.length > 1 ? router.back() : router.push("/repas/recettes"));
  const remove = () => {
    if (!window.confirm(`Supprimer la recette « ${recipe.title} » ?\nTes menus et tes plats restent en place.`)) return;
    startTransition(async () => {
      const result = await deleteRecipe(recipe.id);
      if (result.ok) router.replace("/repas/recettes");
      else setError(result.error);
    });
  };

  const sharing = [recipe.shared ? "partagée avec tous les membres" : null, recipe.publicToken ? "lien public actif" : null].filter(Boolean);
  return (
    <>
      <button type="button" onClick={goBack} className="mb-3 hidden h-9 items-center gap-1 text-[15px] text-primary active:opacity-60 sm:inline-flex">
        <ChevronLeft className="size-4" aria-hidden />
        Retour
      </button>
      <RecipeView
        key={recipe.servings}
        recipe={recipe}
        byline={recipe.mine ? `Ta recette · ${sharing.length > 0 ? sharing.join(" · ") : "visible par ton foyer"}` : `par ${recipe.authorName}`}
        back={
          <button type="button" onClick={goBack} aria-label="Retour" className="kitchen-on-photo">
            <ChevronLeft className="size-5" aria-hidden />
          </button>
        }
        buttons={
          <>
            <FavoriteButton recipeId={recipe.id} title={recipe.title} favorite={recipe.favorite} />
            {recipe.mine ? (
              <>
                <button type="button" onClick={() => setOpen("share")} aria-label="Partager" className="kitchen-on-photo">
                  <Share2 className="size-[18px]" aria-hidden />
                </button>
                <button type="button" onClick={() => setOpen("edit")} aria-label="Modifier" className="kitchen-on-photo">
                  <Pencil className="size-[18px]" aria-hidden />
                </button>
              </>
            ) : null}
          </>
        }
        action={
          <button type="button" onClick={() => setOpen("plan")} className={`${look.btn} ${look.btnPlain} h-12! flex-1 px-3! whitespace-nowrap`}>
            <CalendarPlus className="size-4" aria-hidden />
            Mettre au menu
          </button>
        }
      />
      {error ? (
        <p role="alert" className="mt-4 rounded-xl bg-destructive/12 px-4 py-2.5 text-[15px] text-destructive">
          {error}
        </p>
      ) : null}
      {recipe.mine ? (
        <button type="button" disabled={pending} onClick={remove} className={`${look.btn} ${look.btnRed} mt-6`}>
          <Trash2 className="size-4" aria-hidden />
          Supprimer la recette
        </button>
      ) : null}

      {open === "edit" ? <RecipeEditor recipe={recipe} onClose={close} /> : null}
      {open === "share" ? <RecipeShareSheet recipe={recipe} onClose={close} /> : null}
      {open === "plan" ? <PlanSheet recipe={recipe} planned={planned} onClose={close} /> : null}
    </>
  );
}

"use client";

import { Check, Copy, Share2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Sheet } from "@/shared/ui/sheet";
import { setPublicLink, setRecipeShared } from "../actions/recipes";
import type { ActionResult } from "../actions/meals";
import type { RecipeDetail } from "../view-models";
import { look } from "./look";

/** Who can see the recipe: every member, and / or anyone holding its public link. */
export function RecipeShareSheet({ recipe, onClose }: { recipe: RecipeDetail; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const url = recipe.publicToken ? `${window.location.origin}/recette/${recipe.publicToken}` : null;

  const run = (action: () => Promise<ActionResult>) =>
    startTransition(async () => {
      setError(null);
      try {
        const result = await action();
        if (!result.ok) setError(result.error);
      } catch {
        setError("Pas de connexion, réessaie");
      }
    });
  const toggleLink = (on: boolean) => {
    if (!on && !window.confirm("Désactiver le lien ?\nLes personnes qui l'ont reçu ne pourront plus ouvrir la recette.")) return;
    setCopied(false);
    run(() => setPublicLink(recipe.id, on));
  };
  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setError("Copie impossible : sélectionne le lien");
    }
  };

  return (
    <Sheet title="Partager la recette" onClose={onClose}>
      <div className="grid gap-5">
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="block text-[17px] font-medium">Tous les membres de Save</span>
            <span className="block text-[13px] text-muted-foreground">Ils la trouvent dans Recettes, avec ton prénom.</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={recipe.shared}
            disabled={pending}
            onChange={(event) => {
              const shared = event.target.checked;
              run(() => setRecipeShared(recipe.id, shared));
            }}
            className="ios-switch"
          />
        </label>
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="block text-[17px] font-medium">Lien public</span>
            <span className="block text-[13px] text-muted-foreground">Toute personne qui a le lien voit la recette et ton prénom, sans compte.</span>
          </span>
          <input type="checkbox" role="switch" checked={url !== null} disabled={pending} onChange={(event) => toggleLink(event.target.checked)} className="ios-switch" />
        </label>
        {url ? (
          <div className="grid gap-2">
            <input readOnly value={url} onFocus={(event) => event.target.select()} aria-label="Lien public" className={`${look.field} text-[15px]!`} />
            <div className="flex gap-2">
              <button type="button" onClick={copy} className={`${look.btn} ${look.btnPlain} h-12! flex-1`}>
                {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                {copied ? "Copié" : "Copier"}
              </button>
              {typeof navigator.share === "function" ? (
                <button type="button" onClick={() => navigator.share({ title: recipe.title, url }).catch(() => undefined)} className={`${look.btn} h-12! flex-1`}>
                  <Share2 className="size-4" aria-hidden />
                  Envoyer
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="text-[15px] text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </Sheet>
  );
}

"use client";

import { Heart } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { setFavorite } from "../actions/recipes";

/** ♥ on a photo: answers at once, saved in the background. */
export function FavoriteButton({ recipeId, title, favorite, className = "" }: { recipeId: string; title: string; favorite: boolean; className?: string }) {
  const [shown, setShown] = useOptimistic(favorite);
  const [, startTransition] = useTransition();
  return (
    <button
      type="button"
      aria-pressed={shown}
      aria-label={`Favori : ${title}`}
      onClick={() =>
        startTransition(async () => {
          setShown(!shown);
          await setFavorite(recipeId, !shown);
        })
      }
      className={`kitchen-on-photo ${shown ? "text-destructive!" : ""} ${className}`}
    >
      <Heart className="size-[18px]" fill={shown ? "currentColor" : "none"} aria-hidden />
    </button>
  );
}

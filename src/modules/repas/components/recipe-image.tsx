import type { RecipeType } from "../domain/recipes";
import { DishPhoto } from "./dish-photo";

const EMOJI: Record<RecipeType, string> = { STARTER: "🥗", MAIN: "🍲", DESSERT: "🍰", OTHER: "🥣" };

/** The recipe's photo, or a plain tile when it has none. */
export function RecipeImage({ src, type, title, className = "" }: { src: string | null; type: RecipeType; title: string; className?: string }) {
  if (src) return <DishPhoto src={src} alt={`Photo : ${title}`} className={className} />;
  return (
    <span aria-hidden className={`flex items-center justify-center bg-muted text-5xl ${className}`}>
      {EMOJI[type]}
    </span>
  );
}

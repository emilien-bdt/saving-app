"use client";

import { Minus, Play, Plus } from "lucide-react";
import { type ReactNode, useState } from "react";
import { DIETS, DIFFICULTIES, formatMinutes, formatRecipeAmount, scaleAmount } from "../domain/recipes";
import type { RecipeContent } from "../view-models";
import { CookingMode } from "./cooking-mode";
import { look } from "./look";
import { RecipeImage } from "./recipe-image";

type Props = {
  recipe: RecipeContent;
  /** Under the title ("Ta recette · partagée", "par Camille"). */
  byline: ReactNode;
  /** Over the photo on a phone, next to the title on a computer. */
  buttons?: ReactNode;
  /** Round button at the top left of the photo (phone). */
  back?: ReactNode;
  /** Beside « Cuisiner ». */
  action?: ReactNode;
};

/** A recipe: photo, facts, ingredients for N people, steps, cooking mode. Used by the app and by the public page. */
export function RecipeView({ recipe, byline, buttons, back, action }: Props) {
  const [servings, setServings] = useState(recipe.servings);
  const [cooking, setCooking] = useState(false);
  const ingredients = recipe.ingredients.map((item) => ({ name: item.name, amount: formatRecipeAmount(scaleAmount(item.amount, recipe.servings, servings), item.unit) }));
  const facts = [
    { label: "Préparation", value: recipe.prepMinutes ? formatMinutes(recipe.prepMinutes) : null },
    { label: "Cuisson", value: recipe.cookMinutes ? formatMinutes(recipe.cookMinutes) : null },
    { label: "Difficulté", value: DIFFICULTIES.find((item) => item.id === recipe.difficulty)?.label ?? null },
  ].filter((fact) => fact.value !== null);
  const diets = DIETS.filter((diet) => recipe.diets.includes(diet.id));
  const canCook = recipe.steps.length > 0;
  const step = (by: number) => setServings((current) => Math.min(50, Math.max(1, current + by)));

  return (
    <>
      <article className="grid gap-5 pb-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:grid-rows-[auto_1fr] sm:gap-x-9">
        <div className="relative -mx-4 sm:mx-0">
          <RecipeImage src={recipe.photoUrl} type={recipe.type} title={recipe.title} className="aspect-[16/10] w-full sm:rounded-xl" />
          <div className="absolute inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] flex items-start justify-between gap-2 sm:top-3">
            <span className="sm:hidden">{back}</span>
            <span className="ml-auto flex gap-2">{buttons}</span>
          </div>
        </div>

        <header className="grid content-start gap-3">
          <h1 className="text-[40px]! leading-none font-semibold text-balance [overflow-wrap:anywhere] sm:text-[52px]!">{recipe.title}</h1>
          <p className="text-[15px] text-muted-foreground">{byline}</p>
          <dl className="flex divide-x divide-border text-center">
            {facts.map((fact) => (
              <div key={fact.label} className="flex flex-1 flex-col-reverse px-1">
                <dt className="text-[13px] text-muted-foreground">{fact.label}</dt>
                <dd className="text-[17px] font-semibold">{fact.value}</dd>
              </div>
            ))}
          </dl>
          {diets.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {diets.map((diet) => (
                <li key={diet.id} className="rounded-full bg-positive/15 px-2.5 py-0.5 text-[13px] font-semibold text-positive">
                  {diet.label}
                </li>
              ))}
            </ul>
          ) : null}
          {action || canCook ? (
            <div className="fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:static sm:max-w-md sm:border-0 sm:bg-transparent sm:p-0">
              {action}
              {canCook ? (
                <button type="button" onClick={() => setCooking(true)} className={`${look.btn} h-12! flex-1 whitespace-nowrap`}>
                  <Play className="size-4" aria-hidden />
                  Cuisiner
                </button>
              ) : null}
            </div>
          ) : null}
        </header>

        {ingredients.length > 0 ? (
          <section aria-labelledby="view-ingredients" className="grid content-start gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 id="view-ingredients">Ingrédients</h2>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => step(-1)} disabled={servings === 1} aria-label="Une personne de moins" className={look.iconBtn}>
                  <Minus className="size-4" aria-hidden />
                </button>
                <span aria-live="polite" className="min-w-16 text-center text-[15px] font-semibold tabular-nums">
                  {servings} pers.
                </span>
                <button type="button" onClick={() => step(1)} disabled={servings === 50} aria-label="Une personne de plus" className={look.iconBtn}>
                  <Plus className="size-4" aria-hidden />
                </button>
              </div>
            </div>
            <ul className="divide-y divide-border rounded-2xl bg-card px-3.5">
              {ingredients.map((item, index) => (
                <li key={index} className="flex min-h-11 items-center justify-between gap-4 py-1.5 text-[17px]">
                  <span className="min-w-0 [overflow-wrap:anywhere]">{item.name}</span>
                  <span className="shrink-0 font-semibold tabular-nums">{item.amount}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <span className="hidden sm:block" />
        )}

        {canCook ? (
          <section aria-labelledby="view-steps" className="grid content-start gap-3">
            <h2 id="view-steps">Préparation</h2>
            <ol className="grid gap-4">
              {recipe.steps.map((text, index) => (
                <li key={index} className="flex gap-3">
                  <span aria-hidden className="kitchen-hand w-5 shrink-0 text-destructive">
                    {index + 1}
                  </span>
                  <p className="min-w-0 text-[17px] leading-relaxed [overflow-wrap:anywhere] whitespace-pre-line">{text}</p>
                </li>
              ))}
            </ol>
          </section>
        ) : null}
      </article>
      {cooking ? <CookingMode title={recipe.title} steps={recipe.steps} ingredients={ingredients} onClose={() => setCooking(false)} /> : null}
    </>
  );
}

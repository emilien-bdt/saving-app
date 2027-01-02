"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Sheet } from "@/shared/ui/sheet";
import { planRecipe } from "../actions/recipes";
import { formatWeekParam, mondayOf, parseIsoDate } from "../domain/week";
import type { PlannedSlot, RecipeDetail } from "../view-models";
import { longDayLabel, SLOT_LABELS } from "./labels";
import { look } from "./look";

const keyOf = (item: PlannedSlot) => `${item.dateIso}:${item.slot}`;

/** « Mettre au menu »: the next two weeks, each slot with what is already planned. */
export function PlanSheet({ recipe, planned, onClose }: { recipe: RecipeDetail; planned: readonly PlannedSlot[]; onClose: () => void }) {
  // First free dinner by default.
  const [chosenKey, setChosenKey] = useState(() => {
    const first = planned.find((item) => item.slot === "DINNER" && item.current === null) ?? planned[0];
    return first ? keyOf(first) : "";
  });
  const [done, setDone] = useState<{ keptIngredients: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const chosen = planned.find((item) => keyOf(item) === chosenKey);
  const days = [...new Set(planned.map((item) => item.dateIso))];

  const submit = () => {
    if (!chosen) return;
    startTransition(async () => {
      setError(null);
      try {
        const result = await planRecipe(recipe.id, { date: chosen.dateIso, slot: chosen.slot });
        if (result.ok) setDone(result);
        else setError(result.error);
      } catch {
        setError("Pas de connexion, réessaie");
      }
    });
  };

  if (done && chosen) {
    const week = formatWeekParam(mondayOf(parseIsoDate(chosen.dateIso) ?? new Date()));
    return (
      <Sheet title="C'est au menu" onClose={onClose}>
        <div className="grid gap-4">
          <p className="flex items-start gap-2 text-[17px]">
            <Check className="mt-1 size-5 shrink-0 text-positive" aria-hidden />
            <span>
              « {recipe.title} », {longDayLabel(chosen.dateIso).toLowerCase()} {SLOT_LABELS[chosen.slot].toLowerCase()}.
            </span>
          </p>
          <p className="text-[15px] text-muted-foreground">
            {done.keptIngredients
              ? "Ce plat existait déjà chez toi : les courses utilisent ses ingrédients actuels."
              : recipe.ingredients.length > 0
                ? "Ses ingrédients sont dans les courses de la semaine, pour un repas à 2."
                : "La recette n'a pas d'ingrédients : rien à ajouter aux courses."}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={`${look.btn} ${look.btnPlain} h-12! flex-1`}>
              Fermer
            </button>
            <Link href={`/repas?semaine=${week}`} className={`${look.btn} h-12! flex-1`}>
              Voir la semaine
            </Link>
          </div>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet title="Mettre au menu" onClose={onClose}>
      <div className="grid gap-3">
        <ul className="grid gap-3">
          {days.map((dateIso) => (
            <li key={dateIso} className="grid gap-1.5">
              <span className="px-1 text-[13px] font-medium text-muted-foreground">{longDayLabel(dateIso)}</span>
              <div className="grid grid-cols-2 gap-2">
                {planned
                  .filter((item) => item.dateIso === dateIso)
                  .map((item) => (
                    <button
                      key={item.slot}
                      type="button"
                      aria-pressed={keyOf(item) === chosenKey}
                      onClick={() => setChosenKey(keyOf(item))}
                      className="kitchen-pebble min-h-12 min-w-0 rounded-xl px-3 py-1.5 text-left aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                    >
                      <span className="block text-[15px] font-medium">{SLOT_LABELS[item.slot]}</span>
                      <span className="block truncate text-[13px] opacity-75">{item.current ?? "Libre"}</span>
                    </button>
                  ))}
              </div>
            </li>
          ))}
        </ul>
        <div className="kitchen-sheet-bar grid gap-2">
          {error ? (
            <p role="alert" className="text-[15px] text-destructive">
              {error}
            </p>
          ) : null}
          {chosen?.current ? <p className="text-[15px] font-medium text-warning">Remplace « {chosen.current} »</p> : null}
          <button type="button" disabled={pending || !chosen} onClick={submit} className={`${look.btn} h-12! w-full`}>
            {chosen ? `${longDayLabel(chosen.dateIso)}, ${SLOT_LABELS[chosen.slot].toLowerCase()}` : "Choisis un repas"}
          </button>
        </div>
      </div>
    </Sheet>
  );
}

import { Lock } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { requireSession } from "@/shared/auth/server";
import { todayIso } from "@/shared/lib/today";
import { getMealsBetween, toView } from "../data/meals";
import { getShoppingData } from "../data/shopping";
import { buildShoppingList, lineQuantity } from "../domain/shopping";
import { addDays, formatWeekParam, mondayOf, parseIsoDate, toIsoDate } from "../domain/week";
import type { MealView } from "../view-models";
import { DishPhoto } from "./dish-photo";
import { HomeTicket } from "./home-ticket";
import { dishHue, mealTitle } from "./labels";

function MealLine({ when, meal }: { when: string; meal: MealView | null }) {
  const sides = meal && meal.kind !== "OUT" && meal.dishName && meal.sides.length > 0 ? meal.sides.map((side) => side.name).join(", ") : "";
  return (
    <li className="flex min-h-11 items-center gap-2.5 py-1.5">
      <span className="w-[5.2rem] shrink-0 text-[13px] text-muted-foreground">{when}</span>
      {meal?.photoUrl ? <DishPhoto src={meal.photoUrl} className="size-8 shrink-0 rounded-md" /> : null}
      {meal ? (
        <span className="min-w-0 flex-1">
          <span
            className={`fridge-hand fridge-dish block truncate ${meal.kind === "OUT" ? "text-muted-foreground!" : ""}`}
            style={{ "--hue": dishHue(meal.dishId ?? mealTitle(meal)) } as CSSProperties}
          >
            {meal.kind === "LEFTOVER" ? "Reste · " : ""}
            {mealTitle(meal)}
          </span>
          {sides ? <span className="block truncate text-[13px] text-muted-foreground">{sides}</span> : null}
        </span>
      ) : (
        <span className="min-w-0 flex-1 text-[15px] text-muted-foreground">Rien de prévu</span>
      )}
      {meal ? (
        meal.status === "VALIDATED" ? (
          <Lock className="size-3.5 shrink-0 text-muted-foreground" aria-label="Validé" />
        ) : (
          <span className="shrink-0 rounded-md border border-dashed border-current px-1.5 py-0.5 text-xs font-semibold text-warning">Proposé</span>
        )
      ) : null}
    </li>
  );
}

/** Home widget (blackboard on the fridge): today's lunch and dinner, tomorrow's dinner, and how much of the week is planned. */
export async function RepasHomeWidget(): Promise<ReactNode> {
  const scope = await requireSession();
  const todayIsoValue = todayIso();
  const today = parseIsoDate(todayIsoValue) ?? new Date();
  const monday = mondayOf(today);
  const rows = await getMealsBetween(monday, addDays(monday, 7));
  const meals = rows.map((row) => toView(row, scope));
  const find = (dateIso: string, slot: "LUNCH" | "DINNER") => meals.find((meal) => meal.dateIso === dateIso && meal.slot === slot) ?? null;
  const tomorrowIso = toIsoDate(addDays(today, 1));
  const week = meals.filter((meal) => meal.dateIso <= toIsoDate(addDays(monday, 6)));
  const validated = week.filter((meal) => meal.status === "VALIDATED").length;

  return (
    <>
      <ul className="divide-y divide-border border-t border-border">
        <MealLine when="Ce midi" meal={find(todayIsoValue, "LUNCH")} />
        <MealLine when="Ce soir" meal={find(todayIsoValue, "DINNER")} />
        <MealLine when="Demain soir" meal={find(tomorrowIso, "DINNER")} />
      </ul>
      <p className="border-t border-border pt-1.5 text-[12px] text-muted-foreground">
        Cette semaine : {week.length}/14 repas prévus, {validated} validé{validated > 1 ? "s" : ""}
      </p>
    </>
  );
}

/** Home widget (receipt on the fridge): what is left to buy this week, tickable. */
export async function CoursesHomeWidget(): Promise<ReactNode> {
  const monday = mondayOf(parseIsoDate(todayIso()) ?? new Date());
  const shopping = await getShoppingData(monday);
  const lines = buildShoppingList(shopping.meals, shopping.recipes, shopping.ingredients, shopping.stored).filter((line) => !line.removed);
  return (
    <HomeTicket
      week={formatWeekParam(monday)}
      items={lines.map((line) => ({ ingredientId: line.ingredientId, name: line.name, quantity: lineQuantity(line), checked: line.checked }))}
    />
  );
}

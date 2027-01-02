import { notFound } from "next/navigation";
import { requireSession } from "@/shared/auth/server";
import { addDaysIso, todayIso } from "@/shared/lib/today";
import { getMealsBetween, toView } from "../data/meals";
import { getRecipe } from "../data/recipes";
import { MEAL_SLOTS, parseIsoDate } from "../domain/week";
import type { PlannedSlot } from "../view-models";
import { mealTitle } from "./labels";
import { RecipeScreen } from "./recipe-screen";

const PLAN_DAYS = 14;

/** What is already planned from today on, for « Mettre au menu ». */
async function getPlannedSlots(): Promise<PlannedSlot[]> {
  const scope = await requireSession();
  const days = Array.from({ length: PLAN_DAYS }, (_, index) => addDaysIso(todayIso(), index));
  const first = parseIsoDate(days[0] ?? "") ?? new Date();
  const last = parseIsoDate(days.at(-1) ?? "") ?? first;
  const meals = (await getMealsBetween(first, last)).map((row) => toView(row, scope));
  return days.flatMap((dateIso) =>
    MEAL_SLOTS.map((slot) => {
      const meal = meals.find((item) => item.dateIso === dateIso && item.slot === slot);
      return { dateIso, slot, current: meal ? mealTitle(meal) : null };
    }),
  );
}

/** /repas/recettes/<id> */
export async function RecipePage({ id }: { id: string }) {
  const [recipe, planned] = await Promise.all([getRecipe(id), getPlannedSlots()]);
  if (!recipe) notFound();
  return (
    <main className="mx-auto w-full max-w-[1600px] px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-12">
      <div className="max-w-5xl">
        <RecipeScreen recipe={recipe} planned={planned} />
      </div>
    </main>
  );
}

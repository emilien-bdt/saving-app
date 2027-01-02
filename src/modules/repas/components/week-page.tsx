import { requireSession } from "@/shared/auth/server";
import { todayIso } from "@/shared/lib/today";
import { getDishOptions, getSideOptions } from "../data/dishes";
import { getWeekMeals, toView } from "../data/meals";
import { getIngredientNames, getShoppingData, getStapleOptions } from "../data/shopping";
import { buildShoppingList } from "../domain/shopping";
import { addDays, formatWeekParam, mondayOf, parseIsoDate, parseWeekParam, toIsoDate, weekDays } from "../domain/week";
import { dayLabel, weekTitle } from "./labels";
import { ShoppingBoard } from "./shopping-board";
import { type DayView, WeekBoard } from "./week-board";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** The week's grid, then its shopping list (?semaine=AAAA-Wss, current week by default). */
export async function WeekPage({ searchParams }: Props) {
  const scope = await requireSession();
  const params = await searchParams;
  const today = todayIso();
  const param = typeof params.semaine === "string" ? params.semaine : null;
  const monday = parseWeekParam(param) ?? mondayOf(parseIsoDate(today) ?? new Date());

  const [rows, dishes, sides, shopping, staples, ingredientNames] = await Promise.all([
    getWeekMeals(monday),
    getDishOptions(),
    getSideOptions(),
    getShoppingData(monday),
    getStapleOptions(),
    getIngredientNames(),
  ]);
  const lines = buildShoppingList(shopping.meals, shopping.recipes, shopping.ingredients, shopping.stored);
  const title = weekTitle(toIsoDate(monday), toIsoDate(addDays(monday, 6)));
  const meals = rows.map((row) => toView(row, scope));
  const find = (dateIso: string, slot: "LUNCH" | "DINNER") => meals.find((meal) => meal.dateIso === dateIso && meal.slot === slot) ?? null;

  const days: DayView[] = weekDays(monday).map((date) => {
    const dateIso = toIsoDate(date);
    return { dateIso, label: dayLabel(dateIso), isToday: dateIso === today, lunch: find(dateIso, "LUNCH"), dinner: find(dateIso, "DINNER") };
  });

  return (
    <main className="mx-auto w-full max-w-[1600px] space-y-8 px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-12">
      <WeekBoard
        week={formatWeekParam(monday)}
        title={title}
        previousWeek={formatWeekParam(addDays(monday, -7))}
        nextWeek={formatWeekParam(addDays(monday, 7))}
        days={days}
        dayBeforeDinner={find(toIsoDate(addDays(monday, -1)), "DINNER")}
        dishes={dishes}
        sides={sides}
      />
      <ShoppingBoard week={formatWeekParam(monday)} title={title} lines={lines} staples={staples} ingredientNames={ingredientNames} />
    </main>
  );
}

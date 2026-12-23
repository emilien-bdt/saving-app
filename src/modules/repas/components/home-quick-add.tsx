import type { ReactNode } from "react";
import { todayIso } from "@/shared/lib/today";
import { getDishOptions, getSideOptions } from "../data/dishes";
import { getIngredientNames, getStapleOptions } from "../data/shopping";
import { formatWeekParam, mondayOf, parseIsoDate } from "../domain/week";
import { HomeItemForm, HomeMealForm } from "./home-forms";
import "./kitchen.css";

/** « Repas » in the « + » of the Accueil: the usual meal sheet (any day, any slot). */
export async function RepasQuickAdd(): Promise<ReactNode> {
  const [dishes, sides] = await Promise.all([getDishOptions(), getSideOptions()]);
  return <HomeMealForm dishes={dishes} sides={sides} />;
}

/** « Article » in the « + » of the Accueil: this week's shopping list. */
export async function CoursesQuickAdd(): Promise<ReactNode> {
  const [names, staples] = await Promise.all([getIngredientNames(), getStapleOptions()]);
  const week = formatWeekParam(mondayOf(parseIsoDate(todayIso()) ?? new Date()));
  return <HomeItemForm week={week} names={names} staples={staples} />;
}

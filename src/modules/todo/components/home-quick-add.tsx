import type { ReactNode } from "react";
import { requireSession } from "@/shared/auth/server";
import { todayIso } from "@/shared/lib/today";
import { HomeTaskForm } from "./home-task-form";
import "./postit.css";

/** « Tâche » in the « + » of the Accueil: added to Ma journée, so that it appears on the door at once. */
export async function TodoQuickAdd(): Promise<ReactNode> {
  const { userId } = await requireSession();
  return <HomeTaskForm today={todayIso()} userId={userId} />;
}

import Link from "next/link";
import type { ReactNode } from "react";
import { todayIso } from "@/shared/lib/today";
import { ios } from "@/shared/ui/ios";
import { getLists } from "../data/lists";
import { getOpenTasks } from "../data/tasks";
import { focusTasks, summarizeTasks } from "../domain/tasks";
import { WidgetTasks } from "./widget-tasks";

/** Home widget: Ma journée + overdue and today's tasks (tickable), and what is coming within 7 days. */
export async function TodoHomeWidget(): Promise<ReactNode> {
  const today = todayIso();
  const [tasks, lists] = await Promise.all([getOpenTasks(), getLists()]);
  const summary = summarizeTasks(tasks, today);
  const myDay = tasks.filter((task) => task.myDayIso === today);
  const urgent = focusTasks(tasks, today, 20).filter((task) => task.myDayIso !== today);
  const all = [...myDay, ...urgent];
  const focus = all.slice(0, 6);
  const hidden = all.length - focus.length;

  const counts = [
    summary.overdue > 0 ? { text: `${summary.overdue} en retard`, tone: "text-destructive" } : null,
    { text: `${myDay.length} dans Ma journée`, tone: "" },
    { text: `${summary.today} pour aujourd'hui`, tone: "" },
    { text: `${summary.nextSevenDays} dans les 7 jours`, tone: "" },
  ].filter((count) => count !== null);

  return (
    <div>
      <p className={`${ios.hint} flex flex-wrap gap-x-3`}>
        {counts.map((count) => (
          <span key={count.text} className={count.tone}>
            {count.text}
          </span>
        ))}
      </p>
      {focus.length === 0 ? (
        <p className="py-3 text-[15px] text-muted-foreground">Rien d&apos;urgent pour aujourd&apos;hui.</p>
      ) : (
        <WidgetTasks tasks={focus} lists={lists} today={today} />
      )}
      {hidden > 0 ? (
        <Link href="/todo/ma-journee" className="mt-1 block text-[15px] text-primary">
          {hidden} autre{hidden > 1 ? "s" : ""} à voir
        </Link>
      ) : null}
    </div>
  );
}

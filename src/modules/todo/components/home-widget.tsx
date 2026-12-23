import { ChevronRight, Star } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { todayIso } from "@/shared/lib/today";
import { getLists } from "../data/lists";
import { getOpenTasks } from "../data/tasks";
import { doorTasks, dueLabel, summarizeTasks } from "../domain/tasks";
import type { ListItem, TaskItem } from "../view-models";
import { TaskCheck } from "./task-check";

const ON_COMPUTER = 6;

function Note({ task, list, today }: { task: TaskItem; list: ListItem | undefined; today: string }) {
  const due = task.dueIso && task.dueIso !== today ? dueLabel(task.dueIso, today) : null;
  const detail = due?.label ?? (task.stepCount > 0 ? `${task.stepDoneCount} sur ${task.stepCount}` : "Ce jour");
  return (
    <div className="fridge-note flex h-full flex-col px-2.5 pt-4 pb-0.5 lg:px-3.5">
      <Link
        href={`/todo/toutes?tache=${task.id}`}
        className="fridge-note-title line-clamp-3 text-[15px] leading-[1.28] break-words after:absolute after:inset-0 active:opacity-60 lg:text-[18px]"
      >
        {task.title}
      </Link>
      <div className="mt-auto flex items-center justify-between">
        <span className={`flex min-w-0 items-center gap-1 text-[12px] leading-tight lg:text-[13px] ${due?.tone === "overdue" ? "font-semibold text-destructive" : "text-muted-foreground"}`}>
          {task.priority === "HIGH" ? <Star className="size-3 shrink-0 fill-current" aria-label="Importante" /> : null}
          <span>{detail}</span>
          {list ? <span className="sr-only">, liste {list.name}</span> : null}
        </span>
        <span className="relative z-10 -mr-2.5 lg:-mr-3">
          <TaskCheck id={task.id} done={false} title={task.title} late={due?.tone === "overdue"} />
        </span>
      </div>
    </div>
  );
}

/** Home widget (post-its on the fridge): the most urgent tasks, 3 on a phone, 6 on a larger screen, tickable. */
export async function TodoHomeWidget(): Promise<ReactNode> {
  const today = todayIso();
  const [tasks, lists] = await Promise.all([getOpenTasks(), getLists()]);
  const listById = new Map(lists.map((list) => [list.id, list]));
  const all = doorTasks(tasks, today);
  const shown = all.slice(0, ON_COMPUTER);
  const summary = summarizeTasks(tasks, today);
  const counts = [
    all.length > 0 ? { text: `${all.length} tâche${all.length > 1 ? "s" : ""}`, tone: "" } : null,
    summary.overdue > 0 ? { text: `${summary.overdue} en retard`, tone: "text-destructive" } : null,
    summary.nextSevenDays > 0 ? { text: `${summary.nextSevenDays} sous 7 jours`, tone: "" } : null,
  ].filter((count) => count !== null);

  return (
    <>
      {shown.length === 0 ? (
        <div className="fridge-notes fridge-object">
          <span className="fridge-magnet fridge-magnet-pin" aria-hidden />
          <p className="fridge-note fridge-note-title px-4 pt-5 pb-4 text-center text-[17px]">Rien d&apos;urgent aujourd&apos;hui.</p>
        </div>
      ) : (
        <ul className="fridge-notes grid grid-cols-3 gap-x-2.5 gap-y-6 lg:grid-cols-2 lg:gap-x-6 lg:gap-y-8">
          {shown.map((task, index) => {
            const list = task.listId ? listById.get(task.listId) : undefined;
            return (
              <li
                key={task.id}
                style={list ? ({ "--note": list.color } as CSSProperties) : undefined}
                className={`fridge-object min-h-[8.75rem] lg:min-h-44 ${index >= 3 ? "hidden sm:block" : ""}`}
              >
                <span className="fridge-magnet fridge-magnet-pin" aria-hidden />
                <Note task={task} list={list} today={today} />
              </li>
            );
          })}
        </ul>
      )}
      <Link href="/todo" className="mt-2.5 flex min-h-9 items-center justify-between gap-3 px-1 text-[14px] active:opacity-60 lg:mt-4">
        <span className="min-w-0 truncate text-muted-foreground">
          {counts.map((count, index) => (
            <span key={count.text}>
              {index > 0 ? ", " : ""}
              <span className={count.tone}>{count.text}</span>
            </span>
          ))}
        </span>
        <span className="flex shrink-0 items-center gap-0.5 font-semibold">
          Tout voir
          <ChevronRight className="size-[18px]" aria-hidden />
        </span>
      </Link>
    </>
  );
}

"use client";

import { Bell, CalendarDays, Repeat, StickyNote, Sun } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { type DueTone, dueLabel } from "../domain/tasks";
import type { ListItem, MemberItem, TaskItem } from "../view-models";
import { StarButton } from "./star-button";
import { TaskCheck } from "./task-check";

const TONES: Record<DueTone, string> = {
  overdue: "text-destructive",
  today: "text-primary font-medium",
  soon: "text-foreground",
  normal: "text-muted-foreground",
};

export type RowContext = {
  today: string;
  listById: ReadonlyMap<string, ListItem>;
  memberById: ReadonlyMap<string, MemberItem>;
  /** Show the task's list (smart lists). */
  showList: boolean;
  /** Show the "Ma journée" mark (everywhere but Ma journée). */
  showMyDay: boolean;
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

/** One task: tick circle, title, details underneath (list, Ma journée, steps, due, reminder, repeat, note), star. */
export function TaskRow({ task, ctx, selected, onOpen, handle }: { task: TaskItem; ctx: RowContext; selected?: boolean; onOpen?: (task: TaskItem) => void; handle?: ReactNode }) {
  const done = task.completedAtIso !== null;
  const due = task.dueIso && !done ? dueLabel(task.dueIso, ctx.today) : null;
  const list = task.listId ? ctx.listById.get(task.listId) : undefined;
  const assignee = task.assigneeId ? ctx.memberById.get(task.assigneeId) : undefined;
  const meta: ReactNode[] = [];
  if (ctx.showMyDay && task.myDayIso === ctx.today && !done) {
    meta.push(
      <span key="day" className="inline-flex items-center gap-1">
        <Sun className="size-3" aria-hidden />
        Ma journée
      </span>,
    );
  }
  if (ctx.showList) meta.push(<span key="list">{list ? `${list.emoji ? `${list.emoji} ` : ""}${list.name}` : "Tâches"}</span>);
  if (task.stepCount > 0) meta.push(<span key="steps">{`${task.stepDoneCount} sur ${task.stepCount}`}</span>);
  if (due) {
    meta.push(
      <span key="due" className={`inline-flex items-center gap-1 ${TONES[due.tone]}`}>
        <CalendarDays className="size-3" aria-hidden />
        {due.label}
      </span>,
    );
  }
  if (task.reminderAtIso && !done) meta.push(<Bell key="bell" className="size-3" aria-label="Rappel" />);
  if (task.repeat) meta.push(<Repeat key="repeat" className="size-3" aria-label="Répétée" />);
  if (task.note) meta.push(<StickyNote key="note" className="size-3" aria-label="Avec une note" />);

  return (
    <li
      data-selected={selected || undefined}
      // Paper colour of the note (postit.css): the list's colour, yellow without a list.
      style={list ? ({ "--note": list.color } as CSSProperties) : undefined}
      className={`postit-row flex items-center gap-0.5 transition-colors ${selected ? "bg-primary/10" : ""}`}
    >
      {handle}
      <TaskCheck id={task.id} done={done} title={task.title} late={due?.tone === "overdue"} />
      <button type="button" onClick={() => onOpen?.(task)} className="min-w-0 flex-1 py-2.5 text-left active:opacity-60">
        <span className={`postit-title block truncate text-[17px] leading-[22px] md:text-[15px] ${done ? "text-muted-foreground line-through" : ""}`}>{task.title}</span>
        {meta.length > 0 ? (
          <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] text-muted-foreground md:text-[12px]">
            {meta.flatMap((item, index) => (index === 0 ? [item] : [<span key={`sep-${index}`} aria-hidden>·</span>, item]))}
          </span>
        ) : null}
      </button>
      {assignee ? (
        <span title={`Attribuée à ${assignee.name}`} className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-positive/15 text-[11px] font-semibold text-positive">
          {initials(assignee.name)}
        </span>
      ) : null}
      <StarButton id={task.id} important={task.priority === "HIGH"} title={task.title} />
    </li>
  );
}

"use client";

import { Bell, CalendarDays, Plus, Repeat, Star, X } from "lucide-react";
import { forwardRef, useState, useTransition } from "react";
import { addTask } from "../actions/tasks";
import { dueChipLabel, reminderLabel } from "../domain/quick-dates";
import { type RepeatRule, repeatLabel } from "../domain/repeat";
import type { TodoView } from "../domain/view-route";
import { DueOptions, ReminderOptions, RepeatOptions } from "./pickers";

type Props = {
  view: TodoView;
  today: string;
  userId: string;
  /** Called after each task added (the sheet on a phone stays open for the next one). */
  onAdded?: () => void;
  autoFocus?: boolean;
};

type Panel = "due" | "reminder" | "repeat" | null;

const chip =
  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-muted px-3 text-[14px] text-muted-foreground transition-colors active:opacity-70 aria-pressed:bg-primary/12 aria-pressed:text-primary";

/** "Ajouter une tâche": title + due date, reminder, repeat (+ star); the view gives the rest (list, Ma journée…). */
export const QuickAdd = forwardRef<HTMLInputElement, Props>(function QuickAdd({ view, today, userId, onAdded, autoFocus }, ref) {
  const smart = view.kind === "smart" ? view.id : null;
  const [title, setTitle] = useState("");
  const [due, setDue] = useState<string | null>(smart === "planned" ? today : null);
  const [reminder, setReminder] = useState<string | null>(null);
  const [repeat, setRepeat] = useState<RepeatRule | null>(null);
  const [important, setImportant] = useState(smart === "important");
  const [panel, setPanel] = useState<Panel>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const toggle = (next: Panel) => setPanel((current) => (current === next ? null : next));

  const submit = () => {
    const value = title.trim();
    if (!value) return;
    setTitle("");
    startTransition(async () => {
      const result = await addTask({
        title: value,
        listId: view.kind === "list" ? view.id : null,
        dueDate: due ?? (repeat ? today : null),
        myDay: smart === "my-day",
        important,
        reminderAt: reminder,
        repeat,
        assigneeId: smart === "assigned" ? userId : null,
      });
      if (!result.ok) {
        setTitle(value);
        setError(result.error);
        return;
      }
      setError(null);
      // Next task: options cleared, like the reference app.
      setDue(smart === "planned" ? today : null);
      setReminder(null);
      setRepeat(null);
      setImportant(smart === "important");
      setPanel(null);
      onAdded?.();
    });
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="rounded-2xl bg-card"
    >
      <div className="flex items-center gap-2 px-3">
        <Plus className="size-5 shrink-0 text-primary" aria-hidden />
        <label htmlFor="quick-add" className="sr-only">
          Ajouter une tâche
        </label>
        <input
          id="quick-add"
          ref={ref}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Ajouter une tâche"
          maxLength={200}
          autoComplete="off"
          enterKeyHint="send"
          autoFocus={autoFocus}
          className="h-12 min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-primary md:text-[15px]"
        />
        <button type="submit" disabled={pending || !title.trim()} className="h-8 shrink-0 rounded-full px-2.5 text-[15px] font-semibold text-primary disabled:opacity-30">
          Ajouter
        </button>
      </div>
      <div className="flex gap-1.5 overflow-x-auto border-t border-border px-3 py-2">
        <button type="button" aria-pressed={due !== null} aria-expanded={panel === "due"} onClick={() => toggle("due")} className={chip}>
          <CalendarDays className="size-4" aria-hidden />
          {due ? dueChipLabel(due, today) : "Échéance"}
        </button>
        <button type="button" aria-pressed={reminder !== null} aria-expanded={panel === "reminder"} onClick={() => toggle("reminder")} className={chip}>
          <Bell className="size-4" aria-hidden />
          {reminder ? `${reminderLabel(reminder, today).day} ${reminderLabel(reminder, today).time.replace("Me rappeler à ", "")}` : "Rappel"}
        </button>
        <button type="button" aria-pressed={repeat !== null} aria-expanded={panel === "repeat"} onClick={() => toggle("repeat")} className={chip}>
          <Repeat className="size-4" aria-hidden />
          {repeat ? repeatLabel(repeat) : "Répéter"}
        </button>
        <button type="button" aria-pressed={important} aria-label="Importante" onClick={() => setImportant(!important)} className={chip}>
          <Star className={`size-4 ${important ? "fill-current" : ""}`} aria-hidden />
        </button>
        {due || reminder || repeat ? (
          <button
            type="button"
            aria-label="Effacer les options"
            onClick={() => {
              setDue(smart === "planned" ? today : null);
              setReminder(null);
              setRepeat(null);
              setPanel(null);
            }}
            className={chip}
          >
            <X className="size-4" aria-hidden />
          </button>
        ) : null}
      </div>
      {panel ? (
        <div className="border-t border-border px-1.5 pb-1">
          {panel === "due" ? (
            <DueOptions
              value={due}
              today={today}
              onChange={(value) => {
                setDue(value);
                setPanel(null);
              }}
            />
          ) : null}
          {panel === "reminder" ? (
            <ReminderOptions
              value={reminder}
              onChange={(value) => {
                setReminder(value);
                setPanel(null);
              }}
            />
          ) : null}
          {panel === "repeat" ? (
            <RepeatOptions
              value={repeat}
              onChange={(value) => {
                setRepeat(value);
                setPanel(null);
              }}
            />
          ) : null}
        </div>
      ) : null}
      {error ? <p className="px-4 pb-2 text-sm text-destructive">{error}</p> : null}
    </form>
  );
});

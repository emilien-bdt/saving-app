"use client";

import { ArrowUpRight, Bell, CalendarDays, Check, ListTree, Repeat, Sun, Trash2, UserRound, X } from "lucide-react";
import { type CSSProperties, type ReactNode, useOptimistic, useState, useTransition } from "react";
import { ios } from "@/shared/ui/ios";
import { addStep, deleteStep, promoteStep, updateStep } from "../actions/steps";
import { deleteTask, updateTask } from "../actions/tasks";
import { dueDetailLabel, reminderLabel, shortDayLabel } from "../domain/quick-dates";
import { type RepeatRule, repeatLabel } from "../domain/repeat";
import type { TaskPatchInput } from "../schemas/task";
import type { ListItem, MemberItem, StepItem, TaskDetail as Detail, TaskItem } from "../view-models";
import { DueOptions, ReminderOptions, RepeatOptions } from "./pickers";
import { StarButton } from "./star-button";
import { TaskCheck } from "./task-check";

type Props = {
  /** Row data at once, the full detail (steps) once loaded. */
  task: TaskItem;
  detail: Detail | null;
  lists: readonly ListItem[];
  members: readonly MemberItem[];
  today: string;
  onClose: () => void;
};

type Panel = "due" | "reminder" | "repeat" | null;

function OptionRow({
  icon,
  label,
  active,
  sub,
  onClick,
  onClear,
  expanded,
  tone,
}: {
  icon: ReactNode;
  label: string;
  active: boolean;
  sub?: string;
  onClick: () => void;
  onClear?: () => void;
  expanded?: boolean;
  tone?: string;
}) {
  return (
    <div className="flex items-center">
      <button type="button" onClick={onClick} aria-expanded={expanded} className={`${ios.rowButton} min-w-0 flex-1 ${active ? (tone ?? "text-primary") : "text-muted-foreground"}`}>
        <span className="shrink-0 [&_svg]:size-5">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[16px] md:text-[15px]">{label}</span>
          {sub ? <span className="block truncate text-[13px] text-muted-foreground">{sub}</span> : null}
        </span>
      </button>
      {active && onClear ? (
        <button type="button" onClick={onClear} aria-label={`Retirer : ${label}`} className={`${ios.iconButtonPlain} mr-2`}>
          <X className="size-4" aria-hidden />
        </button>
      ) : null}
    </div>
  );
}

function Steps({ taskId, steps }: { taskId: string; steps: StepItem[] }) {
  type StepAction = { type: "add"; title: string } | { type: "toggle"; id: string } | { type: "delete"; id: string } | { type: "rename"; id: string; title: string };
  const [optimistic, apply] = useOptimistic(steps, (current: StepItem[], action: StepAction) => {
    switch (action.type) {
      case "add":
        return [...current, { id: `new-${current.length}`, title: action.title, done: false }];
      case "toggle":
        return current.map((step) => (step.id === action.id ? { ...step, done: !step.done } : step));
      case "delete":
        return current.filter((step) => step.id !== action.id);
      case "rename":
        return current.map((step) => (step.id === action.id ? { ...step, title: action.title } : step));
    }
  });
  const [, startTransition] = useTransition();
  const [draft, setDraft] = useState("");
  const run = (action: StepAction, call: () => Promise<unknown>) =>
    startTransition(async () => {
      apply(action);
      await call();
    });

  return (
    <ul className="divide-y divide-border">
      {optimistic.map((step) => (
        <li key={step.id} className="group flex items-center gap-0.5 pr-1">
          <button
            type="button"
            role="checkbox"
            aria-checked={step.done}
            aria-label={step.done ? `Étape « ${step.title} » : décocher` : `Étape « ${step.title} » : cocher`}
            onClick={() => run({ type: "toggle", id: step.id }, () => updateStep(step.id, { done: !step.done }))}
            className="inline-flex size-10 shrink-0 items-center justify-center"
          >
            {step.done ? (
              <span className="inline-flex size-[18px] items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="size-3" strokeWidth={3.2} aria-hidden />
              </span>
            ) : (
              <span className="size-[18px] rounded-full border-2 border-muted-foreground/60" aria-hidden />
            )}
          </button>
          <input
            key={`${step.id}-${step.title}`}
            defaultValue={step.title}
            aria-label="Étape"
            maxLength={200}
            enterKeyHint="done"
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
            onBlur={(event) => {
              const title = event.target.value.trim();
              if (title && title !== step.title) run({ type: "rename", id: step.id, title }, () => updateStep(step.id, { title }));
              else event.target.value = step.title;
            }}
            className={`h-10 min-w-0 flex-1 bg-transparent text-[16px] outline-none md:text-[15px] ${step.done ? "text-muted-foreground line-through" : ""}`}
          />
          <button type="button" aria-label={`Promouvoir « ${step.title} » en tâche`} title="Promouvoir en tâche" onClick={() => run({ type: "delete", id: step.id }, () => promoteStep(step.id))} className={ios.iconButtonPlain}>
            <ArrowUpRight className="size-4" aria-hidden />
          </button>
          <button type="button" aria-label={`Supprimer l'étape « ${step.title} »`} onClick={() => run({ type: "delete", id: step.id }, () => deleteStep(step.id))} className={ios.iconButtonPlain}>
            <X className="size-4" aria-hidden />
          </button>
        </li>
      ))}
      <li>
        <form
          className="flex items-center gap-0.5"
          onSubmit={(event) => {
            event.preventDefault();
            const title = draft.trim();
            if (!title) return;
            setDraft("");
            run({ type: "add", title }, () => addStep(taskId, title));
          }}
        >
          <span className="inline-flex size-10 shrink-0 items-center justify-center text-primary">
            <ListTree className="size-[18px]" aria-hidden />
          </span>
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={optimistic.length > 0 ? "Étape suivante" : "Ajouter une étape"}
            aria-label="Nouvelle étape"
            maxLength={200}
            enterKeyHint="send"
            className="h-11 min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-primary md:text-[15px]"
          />
        </form>
      </li>
    </ul>
  );
}

const createdFormat = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short", year: "numeric" });

/** Everything about one task, each change saved at once (detail panel on a computer, sheet on a phone). */
export function TaskDetailBody({ task, detail, lists, members, today, onClose }: Props) {
  const [values, setValues] = useState(() => ({
    due: task.dueIso,
    reminder: task.reminderAtIso,
    repeat: task.repeat,
    myDay: task.myDayIso === today,
    listId: task.listId,
    assigneeId: task.assigneeId,
  }));
  const [panel, setPanel] = useState<Panel>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();
  const list = values.listId ? lists.find((item) => item.id === values.listId) : undefined;

  const save = (patch: TaskPatchInput, local: Partial<typeof values> = {}) => {
    setValues((current) => ({ ...current, ...local }));
    startTransition(async () => {
      const result = await updateTask(task.id, patch);
      setError(result.ok ? null : result.error);
    });
  };
  const toggle = (next: Panel) => setPanel((current) => (current === next ? null : next));
  const done = task.completedAtIso !== null;
  const reminder = values.reminder ? reminderLabel(values.reminder, today) : null;

  return (
    <div className="grid gap-3">
      <div className={`${ios.card} postit-head overflow-hidden`} style={list ? ({ "--note": list.color } as CSSProperties) : undefined}>
        <div className="flex items-start gap-0.5 pr-1">
          <TaskCheck id={task.id} done={done} title={task.title} />
          <textarea
            key={`${task.id}-${task.title}`}
            defaultValue={task.title}
            aria-label="Titre"
            rows={1}
            maxLength={200}
            enterKeyHint="done"
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
            onBlur={(event) => {
              const title = event.target.value.trim();
              if (title && title !== task.title) save({ title });
              else event.target.value = task.title;
            }}
            className={`field-sizing-content min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-[20px] leading-6 font-semibold outline-none ${done ? "text-muted-foreground line-through" : ""}`}
          />
          <StarButton id={task.id} important={task.priority === "HIGH"} title={task.title} />
        </div>
        {detail ? <Steps taskId={task.id} steps={detail.steps} /> : <p className="px-4 py-3 text-[13px] text-muted-foreground">Chargement des étapes…</p>}
      </div>

      <div className={ios.group}>
        <OptionRow
          icon={<Sun />}
          label={values.myDay ? "Ajoutée à Ma journée" : "Ajouter à Ma journée"}
          active={values.myDay}
          onClick={() => !values.myDay && save({ myDay: true }, { myDay: true })}
          onClear={() => save({ myDay: false }, { myDay: false })}
        />
      </div>

      <div className={ios.group}>
        <div>
          <OptionRow
            icon={<Bell />}
            label={reminder ? reminder.time : "Me le rappeler"}
            sub={reminder?.day}
            active={reminder !== null}
            expanded={panel === "reminder"}
            onClick={() => toggle("reminder")}
            onClear={() => save({ reminderAt: null }, { reminder: null })}
          />
          {panel === "reminder" ? (
            <div className="px-2 pb-1">
              <ReminderOptions
                value={values.reminder}
                onChange={(value) => {
                  save({ reminderAt: value }, { reminder: value });
                  setPanel(null);
                }}
              />
            </div>
          ) : null}
        </div>
        <div>
          <OptionRow
            icon={<CalendarDays />}
            label={values.due ? dueDetailLabel(values.due, today) : "Ajouter une date d'échéance"}
            active={values.due !== null}
            tone={values.due && values.due < today ? "text-destructive" : undefined}
            expanded={panel === "due"}
            onClick={() => toggle("due")}
            onClear={() => save({ dueDate: null }, { due: null })}
          />
          {panel === "due" ? (
            <div className="px-2 pb-1">
              <DueOptions
                value={values.due}
                today={today}
                onChange={(value) => {
                  save({ dueDate: value }, { due: value });
                  setPanel(null);
                }}
              />
            </div>
          ) : null}
        </div>
        <div>
          <OptionRow
            icon={<Repeat />}
            label={values.repeat ? repeatLabel(values.repeat) : "Répéter"}
            active={values.repeat !== null}
            expanded={panel === "repeat"}
            onClick={() => toggle("repeat")}
            onClear={() => save({ repeat: null }, { repeat: null })}
          />
          {panel === "repeat" ? (
            <div className="px-2 pb-1">
              <RepeatOptions
                value={values.repeat}
                onChange={(value: RepeatRule | null) => {
                  // A repeating task needs a start: today when it has no due date (set by the server too).
                  save({ repeat: value }, { repeat: value, due: values.due ?? (value ? today : null) });
                  setPanel(null);
                }}
              />
            </div>
          ) : null}
        </div>
      </div>

      <div className={ios.group}>
        <label className={`${ios.row} justify-between`}>
          <span className="text-[16px] text-muted-foreground md:text-[15px]">Liste</span>
          <select
            value={values.listId ?? ""}
            onChange={(event) => {
              const listId = event.target.value || null;
              const target = listId ? lists.find((item) => item.id === listId) : undefined;
              save({ listId }, { listId, assigneeId: target?.shared ? values.assigneeId : null });
            }}
            className="h-9 max-w-[65%] rounded-full bg-muted px-3 text-[15px]"
          >
            <option value="">Tâches</option>
            {lists.map((item) => (
              <option key={item.id} value={item.id}>
                {item.emoji ? `${item.emoji} ` : ""}
                {item.name}
              </option>
            ))}
          </select>
        </label>
        {list?.shared && members.length > 0 ? (
          <label className={`${ios.row} justify-between`}>
            <span className="inline-flex items-center gap-2 text-[16px] text-muted-foreground md:text-[15px]">
              <UserRound className="size-5" aria-hidden />
              Attribuée à
            </span>
            <select
              value={values.assigneeId ?? ""}
              onChange={(event) => save({ assigneeId: event.target.value || null }, { assigneeId: event.target.value || null })}
              className="h-9 max-w-[65%] rounded-full bg-muted px-3 text-[15px]"
            >
              <option value="">Personne</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      <div className={`${ios.card} postit-memo`}>
        <label htmlFor={`note-${task.id}`} className="sr-only">
          Note
        </label>
        <textarea
          id={`note-${task.id}`}
          key={`${task.id}-note`}
          defaultValue={task.note ?? ""}
          placeholder="Ajouter une note"
          maxLength={2000}
          onBlur={(event) => {
            if (event.target.value !== (task.note ?? "")) save({ note: event.target.value });
          }}
          className="field-sizing-content min-h-24 w-full resize-none bg-transparent px-4 py-3 text-[16px] outline-none placeholder:text-muted-foreground md:text-[15px]"
        />
      </div>

      {error ? <p className={ios.alertError}>{error}</p> : null}

      <div className="flex items-center justify-between gap-2 px-1 pb-2">
        <span className={ios.hint}>
          {done && task.completedAtIso
            ? `Terminée le ${shortDayLabel(task.completedAtIso.slice(0, 10), today).toLowerCase()}`
            : `Créée le ${createdFormat.format(new Date(task.createdAtIso))}`}
          {detail?.createdByName ? ` par ${detail.createdByName}` : ""}
        </span>
        {confirmDelete ? (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await deleteTask(task.id);
                if (result.ok) onClose();
                else setError(result.error);
              })
            }
            className="h-9 rounded-full bg-destructive/12 px-3.5 text-[15px] font-semibold text-destructive"
          >
            Supprimer la tâche ?
          </button>
        ) : (
          <button type="button" aria-label="Supprimer la tâche" onClick={() => setConfirmDelete(true)} className={ios.iconButtonDanger}>
            <Trash2 className="size-4" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}

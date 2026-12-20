"use client";

import { ArrowUpDown, ChevronLeft, Lightbulb, MoreHorizontal, Plus, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { ios } from "@/shared/ui/ios";
import { PageHeader } from "@/shared/ui/page-header";
import { Sheet } from "@/shared/ui/sheet";
import { clearCompletedTasks, setViewSort, updateTask } from "../actions/tasks";
import type { TaskGroup } from "../domain/tasks";
import type { TodoView } from "../domain/view-route";
import { SORT_LABELS, type SortMode } from "../domain/views";
import type { GroupItem, ListItem, MemberItem, TaskDetail, TaskItem } from "../view-models";
import { ListEditor } from "./list-editor";
import { QuickAdd } from "./quick-add";
import { TaskDetailBody } from "./task-detail";
import { type RowContext, TaskRow } from "./task-row";
import { SortableTasks } from "./sortable-tasks";

export type ScreenProps = {
  view: TodoView;
  /** Search results: no quick add, no sort. */
  search?: string;
  title: string;
  /** Title colour: a theme class (smart lists) or a list's colour. */
  accent: { className?: string; color?: string };
  eyebrow?: string;
  /** Open tasks, already sorted / grouped by the server. */
  groups: TaskGroup<TaskItem>[];
  completed: TaskItem[];
  completedTotal: number;
  /** Manual order: tasks can be dragged. */
  draggable: boolean;
  sort: { mode: SortMode; reversed: boolean } | null;
  suggestions: { id: string; label: string; tasks: TaskItem[] }[] | null;
  emptyText: string;
  list: ListItem | null;
  lists: ListItem[];
  groupsOfLists: GroupItem[];
  members: MemberItem[];
  detail: TaskDetail | null;
  today: string;
  userId: string;
  showList: boolean;
};

const desktopQuery = "(min-width: 1024px)";
function useIsDesktop(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(desktopQuery);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(desktopQuery).matches,
    () => false,
  );
}

function SortSheet({ view, sort, onClose }: { view: TodoView; sort: { mode: SortMode; reversed: boolean }; onClose: () => void }) {
  const [pending, startTransition] = useTransition();
  const apply = (mode: SortMode, reversed: boolean) =>
    startTransition(async () => {
      await setViewSort(view, { mode, reversed });
      onClose();
    });
  return (
    <Sheet title="Trier par" onClose={onClose}>
      <div className="grid gap-4">
        <ul className={ios.group} role="radiogroup" aria-label="Tri">
          {(Object.keys(SORT_LABELS) as SortMode[]).map((mode) => (
            <li key={mode}>
              <button type="button" role="radio" aria-checked={sort.mode === mode} disabled={pending} onClick={() => apply(mode, false)} className={`${ios.rowButton} justify-between`}>
                {SORT_LABELS[mode]}
                {sort.mode === mode ? <span className="text-primary">✓</span> : null}
              </button>
            </li>
          ))}
        </ul>
        {sort.mode !== "MANUAL" ? (
          <label className={`${ios.cardPad} flex items-center justify-between gap-3 text-[16px]`}>
            Inverser l&apos;ordre
            <input type="checkbox" role="switch" checked={sort.reversed} disabled={pending} onChange={(event) => apply(sort.mode, event.target.checked)} className="ios-switch" />
          </label>
        ) : (
          <p className={ios.hint}>Ordre personnalisé : fais glisser les tâches par la poignée ⋮⋮ pour les ranger.</p>
        )}
      </div>
    </Sheet>
  );
}

function SuggestionsSheet({ groups, ctx, onClose }: { groups: NonNullable<ScreenProps["suggestions"]>; ctx: RowContext; onClose: () => void }) {
  const [added, setAdded] = useState<ReadonlySet<string>>(new Set());
  const [, startTransition] = useTransition();
  return (
    <Sheet title="Suggestions pour Ma journée" onClose={onClose}>
      {groups.length === 0 ? (
        <p className={ios.empty}>Rien à suggérer : tout est déjà dans Ma journée ou sans échéance proche.</p>
      ) : (
        <div className="grid gap-4">
          {groups.map((group) => (
            <section key={group.id}>
              <h3 className={ios.sectionLabel}>{group.label}</h3>
              <ul className={ios.group}>
                {group.tasks.map((task) => {
                  const list = task.listId ? ctx.listById.get(task.listId) : undefined;
                  const isAdded = added.has(task.id);
                  return (
                    <li key={task.id} className={`${ios.row} pr-2`}>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[16px]">{task.title}</span>
                        <span className="block truncate text-[13px] text-muted-foreground">{list ? list.name : "Tâches"}</span>
                      </span>
                      <button
                        type="button"
                        aria-label={isAdded ? `« ${task.title} » ajoutée` : `Ajouter « ${task.title} » à Ma journée`}
                        disabled={isAdded}
                        onClick={() => {
                          setAdded((current) => new Set(current).add(task.id));
                          startTransition(async () => void (await updateTask(task.id, { myDay: true })));
                        }}
                        className={isAdded ? ios.iconButtonPlain : ios.iconButton}
                      >
                        {isAdded ? "✓" : <Plus className="size-[18px]" aria-hidden />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Sheet>
  );
}

/** One list (smart or personal): header, add bar, tasks, done tasks, task detail. */
export function ViewScreen(props: ScreenProps) {
  const { view, search, groups, completed, completedTotal, today, detail, lists, members } = props;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isDesktop = useIsDesktop();
  const tacheParam = searchParams.get("tache");
  const [openId, setOpenId] = useState<string | null>(tacheParam);
  const [sheet, setSheet] = useState<"sort" | "suggestions" | "list" | "add" | null>(null);
  const [pending, startTransition] = useTransition();
  const addRef = useRef<HTMLInputElement>(null);

  // Back / forward buttons change ?tache=: follow it (state adjusted during render, no effect).
  const [seenParam, setSeenParam] = useState(tacheParam);
  if (seenParam !== tacheParam) {
    setSeenParam(tacheParam);
    setOpenId(tacheParam);
  }

  const ctx: RowContext = useMemo(
    () => ({
      today,
      listById: new Map(lists.map((list) => [list.id, list])),
      memberById: new Map(members.map((member) => [member.id, member])),
      showList: props.showList,
      showMyDay: !(view.kind === "smart" && view.id === "my-day"),
    }),
    [today, lists, members, props.showList, view],
  );

  const allTasks = useMemo(
    () => [...groups.flatMap((group) => group.tasks), ...completed, ...(props.suggestions ?? []).flatMap((group) => group.tasks)],
    [groups, completed, props.suggestions],
  );
  const openTask = openId ? (detail?.id === openId ? detail : allTasks.find((task) => task.id === openId)) : undefined;

  const hrefWith = (tache: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (tache) params.set("tache", tache);
    else params.delete("tache");
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  };
  const open = (task: TaskItem) => {
    setOpenId(task.id);
    router.push(hrefWith(task.id), { scroll: false });
  };
  const close = () => {
    setOpenId(null);
    router.push(hrefWith(null), { scroll: false });
  };

  const smart = view.kind === "smart" ? view.id : null;
  const openCount = groups.reduce((sum, group) => sum + group.tasks.length, 0);
  const detailBody = openTask ? (
    <TaskDetailBody key={openTask.id} task={openTask} detail={detail?.id === openTask.id ? detail : null} lists={lists} members={members} today={today} onClose={close} />
  ) : null;

  return (
    <div className={openTask && isDesktop ? "lg:grid lg:grid-cols-[minmax(0,1fr)_24rem]" : ""}>
      <div className="min-w-0">
        <div className="px-4 pt-3 md:hidden">
          <Link href="/todo" className="-ml-1.5 inline-flex h-9 items-center text-[17px] text-primary active:opacity-60">
            <ChevronLeft className="size-6" aria-hidden />
            Listes
          </Link>
        </div>
        <PageHeader
          title={props.title}
          eyebrow={props.eyebrow}
          titleClassName={props.accent.className}
          titleStyle={props.accent.color ? { color: props.accent.color } : undefined}
          actions={
            <>
              {props.suggestions ? (
                <button type="button" onClick={() => setSheet("suggestions")} aria-label="Suggestions" title="Suggestions" className={ios.iconButton}>
                  <Lightbulb className="size-[18px]" aria-hidden />
                </button>
              ) : null}
              {props.sort ? (
                <button type="button" onClick={() => setSheet("sort")} aria-label="Trier" title="Trier" className={ios.iconButton}>
                  <ArrowUpDown className="size-[18px]" aria-hidden />
                </button>
              ) : null}
              {props.list ? (
                <button type="button" onClick={() => setSheet("list")} aria-label="Réglages de la liste" title="Réglages de la liste" className={ios.iconButton}>
                  <MoreHorizontal className="size-[18px]" aria-hidden />
                </button>
              ) : null}
            </>
          }
        />

        <main className={`${ios.page} max-w-5xl space-y-4`}>
          {!search && smart !== "completed" ? (
            <div className="hidden md:block">
              <QuickAdd view={view} today={today} userId={props.userId} />
            </div>
          ) : null}

          {props.sort && props.sort.mode !== "MANUAL" ? (
            <p className={`${ios.hint} flex items-center gap-2 px-1`}>
              Trié par {SORT_LABELS[props.sort.mode].toLowerCase()}
              {props.sort.reversed ? " (inversé)" : ""}
              <button type="button" aria-label="Revenir à l'ordre personnalisé" onClick={() => startTransition(async () => void (await setViewSort(view, { mode: "MANUAL", reversed: false })))} className="inline-flex size-6 items-center justify-center rounded-full bg-muted">
                <X className="size-3" aria-hidden />
              </button>
            </p>
          ) : null}

          {openCount === 0 && smart !== "completed" ? (
            <div className={ios.empty}>
              <p>{props.emptyText}</p>
              {props.suggestions && props.suggestions.length > 0 ? (
                <button type="button" onClick={() => setSheet("suggestions")} className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-primary/12 px-4 font-semibold text-primary">
                  <Lightbulb className="size-4" aria-hidden />
                  Voir les suggestions
                </button>
              ) : null}
            </div>
          ) : (
            groups.map((group) => (
              <section key={group.id} aria-label={group.label}>
                {groups.length > 1 || group.id !== "all" ? (
                  <h2 className={`${ios.sectionLabel} flex justify-between ${group.id === "overdue" ? "text-destructive" : ""}`}>
                    {group.label}
                    <span className="normal-case">{group.tasks.length}</span>
                  </h2>
                ) : null}
                <SortableTasks view={view} tasks={group.tasks} ctx={ctx} enabled={props.draggable} selectedId={openTask?.id ?? null} onOpen={open} />
              </section>
            ))
          )}

          {completedTotal > 0 ? (
            <details className="group" open={smart === "completed" || undefined}>
              <summary className={`${ios.sectionLabel} flex cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden`}>
                <span>Terminées ({completedTotal})</span>
                <span className="text-primary normal-case group-open:hidden">Afficher</span>
                <span className="hidden text-primary normal-case group-open:inline">Masquer</span>
              </summary>
              <ul className={`${ios.group} postit-stack`}>
                {completed.map((task) => (
                  <TaskRow key={task.id} task={task} ctx={ctx} selected={openTask?.id === task.id} onOpen={open} />
                ))}
              </ul>
              <div className="flex items-center justify-between gap-2 px-4 pt-2">
                <span className={ios.hint}>{completedTotal > completed.length ? `${completed.length} plus récentes affichées` : ""}</span>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => startTransition(async () => void (await clearCompletedTasks(view)))}
                  className="text-[15px] text-destructive disabled:opacity-40"
                >
                  Effacer les terminées
                </button>
              </div>
            </details>
          ) : smart === "completed" ? (
            <p className={ios.empty}>{props.emptyText}</p>
          ) : null}
        </main>

        {!search && smart !== "completed" ? (
          <button
            type="button"
            onClick={() => setSheet("add")}
            className="fixed inset-x-4 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 flex h-12 items-center gap-2 rounded-2xl bg-card px-4 text-[17px] text-primary shadow-lg ring-1 ring-border active:scale-[0.98] sm:bottom-4 md:hidden"
          >
            <Plus className="size-5" aria-hidden />
            Ajouter une tâche
          </button>
        ) : null}
      </div>

      {openTask && isDesktop ? (
        <aside aria-label="Détail de la tâche" className="sticky top-14 h-[calc(100dvh-3.5rem)] overflow-y-auto border-l border-border bg-background px-4 pt-3 pb-6">
          <div className="mb-2 flex justify-end">
            <button type="button" onClick={close} aria-label="Fermer le détail" className={ios.iconButton}>
              <X className="size-4" aria-hidden />
            </button>
          </div>
          {detailBody}
        </aside>
      ) : null}
      {openTask && !isDesktop ? (
        <Sheet title={openTask.listId ? (ctx.listById.get(openTask.listId)?.name ?? "Tâche") : "Tâches"} onClose={close}>
          {/* Grouped cards on the sheet: the page background as card colour, like iOS settings sheets. */}
          <div className="[--card:var(--background)]">{detailBody}</div>
        </Sheet>
      ) : null}

      {sheet === "add" ? (
        <Sheet title={`Ajouter à « ${props.title} »`} onClose={() => setSheet(null)} initialFocus={addRef}>
          <QuickAdd ref={addRef} view={view} today={today} userId={props.userId} onAdded={() => addRef.current?.focus()} />
          <p className={`${ios.hint} px-1 pt-2`}>Ajoute plusieurs tâches à la suite ; glisse vers le bas pour fermer.</p>
        </Sheet>
      ) : null}
      {sheet === "sort" && props.sort ? <SortSheet view={view} sort={props.sort} onClose={() => setSheet(null)} /> : null}
      {sheet === "suggestions" && props.suggestions ? <SuggestionsSheet groups={props.suggestions} ctx={ctx} onClose={() => setSheet(null)} /> : null}
      {sheet === "list" && props.list ? <ListEditor list={props.list} groups={props.groupsOfLists} onClose={() => setSheet(null)} /> : null}
    </div>
  );
}

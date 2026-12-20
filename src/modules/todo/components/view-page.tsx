import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { requireSession } from "@/shared/auth/server";
import { todayIso } from "@/shared/lib/today";
import { getGroups, getLists, getMembers } from "../data/lists";
import { getOpenTasks, getTaskDetail, getViewTasks, searchTasks } from "../data/tasks";
import { sortCookieName, type TodoView } from "../domain/view-route";
import { groupPlanned, SMART_LISTS, type SmartListId, type SortMode, sortTasks, suggestMyDay } from "../domain/views";
import type { TaskGroup } from "../domain/tasks";
import type { TaskItem } from "../view-models";
import { SMART_STYLE } from "./view-style";
import { type ScreenProps, ViewScreen } from "./view-screen";

type Props = { view: TodoView | { kind: "search"; query: string }; searchParams: Promise<Record<string, string | string[] | undefined>> };

const EMPTY: Record<SmartListId, string> = {
  "my-day": "Concentre-toi sur ta journée : ajoute ici ce que tu veux faire aujourd'hui. La liste repart à zéro chaque matin, les tâches restent dans leur liste.",
  important: "Touche l'étoile d'une tâche pour la retrouver ici.",
  planned: "Les tâches avec une échéance ou un rappel apparaissent ici.",
  assigned: "Les tâches qu'on t'attribue dans les listes partagées du foyer apparaissent ici.",
  all: "Aucune tâche à faire.",
  completed: "Aucune tâche terminée.",
  inbox: "Les tâches ajoutées sans liste arrivent ici.",
};

const SORT_MODES: readonly SortMode[] = ["MANUAL", "IMPORTANCE", "DUE_DATE", "ALPHABETICAL", "CREATED"];

function parseSortCookie(value: string | undefined): { mode: SortMode; reversed: boolean } {
  const [mode, direction] = (value ?? "").split(":");
  return { mode: SORT_MODES.find((item) => item === mode) ?? "MANUAL", reversed: direction === "desc" };
}

const dayFormat = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });

/** Server side of a To do list page: loads, sorts and groups; ViewScreen does the rest. */
export async function TodoViewPage({ view: requested, searchParams }: Props) {
  const scope = await requireSession();
  const params = await searchParams;
  const today = todayIso();
  const tache = typeof params.tache === "string" && /^[a-z0-9]{1,64}$/i.test(params.tache) ? params.tache : null;
  const [lists, groupsOfLists, members, detail] = await Promise.all([getLists(), getGroups(), getMembers(), tache ? getTaskDetail(tache) : null]);
  const shared = { lists, groupsOfLists, members: members.length > 1 ? members : [], detail, today, userId: scope.userId };

  if (requested.kind === "search") {
    const results = requested.query ? await searchTasks(requested.query) : [];
    const open = results.filter((task) => task.completedAtIso === null);
    const done = results.filter((task) => task.completedAtIso !== null);
    const screen: ScreenProps = {
      ...shared,
      view: { kind: "smart", id: "all" },
      search: requested.query,
      title: requested.query ? `« ${requested.query} »` : "Rechercher",
      accent: { className: "text-primary" },
      eyebrow: `${results.length} résultat${results.length > 1 ? "s" : ""}`,
      groups: open.length > 0 ? [{ id: "all", label: "À faire", tasks: open }] : [],
      completed: done,
      completedTotal: done.length,
      draggable: false,
      sort: null,
      suggestions: null,
      emptyText: requested.query ? "Aucune tâche à faire ne correspond." : "Tape un mot dans la recherche.",
      list: null,
      showList: true,
    };
    return <ViewScreen {...screen} />;
  }

  const view = requested;
  const list = view.kind === "list" ? lists.find((item) => item.id === view.id) : null;
  if (view.kind === "list" && !list) notFound();
  const smart = view.kind === "smart" ? view.id : null;

  const { open, completed, completedTotal } = await getViewTasks(view);
  const sort = list ? { mode: list.sortMode, reversed: list.sortReversed } : smart ? parseSortCookie((await cookies()).get(sortCookieName(smart))?.value) : null;
  const sortable = smart !== "planned" && smart !== "completed";
  let groups: TaskGroup<TaskItem>[];
  if (smart === "planned") groups = groupPlanned(open, today);
  else groups = open.length > 0 ? [{ id: "all", label: "À faire", tasks: sortTasks(open, sort?.mode ?? "MANUAL", sort?.reversed ?? false) }] : [];

  const suggestions = smart === "my-day" ? suggestMyDay(await getOpenTasks(), today) : null;
  const title = list ? `${list.emoji ? `${list.emoji} ` : ""}${list.name}` : (SMART_LISTS.find((item) => item.id === smart)?.label ?? "Tâches");
  const eyebrow = smart === "my-day" ? dayFormat.format(new Date(`${today}T00:00:00Z`)) : list?.shared ? "Partagée avec le foyer" : undefined;

  const screen: ScreenProps = {
    ...shared,
    view,
    title,
    accent: list ? { color: list.color } : { className: smart ? SMART_STYLE[smart].text : "" },
    eyebrow,
    groups,
    completed,
    completedTotal,
    draggable: sortable && (sort?.mode ?? "MANUAL") === "MANUAL",
    sort: sortable ? sort : null,
    suggestions,
    emptyText: list ? "Aucune tâche dans cette liste. Ajoute la première !" : EMPTY[smart ?? "all"],
    list: list ?? null,
    showList: view.kind === "smart" && smart !== "inbox",
  };
  return <ViewScreen {...screen} />;
}

/** Which list a To do page shows, and its address. */
import { isSmartListId, type SmartListId } from "./views";

export type TodoView = { kind: "smart"; id: SmartListId } | { kind: "list"; id: string };

const SLUGS: Record<SmartListId, string> = {
  "my-day": "ma-journee",
  important: "important",
  planned: "planifie",
  assigned: "attribuees",
  all: "toutes",
  completed: "terminees",
  inbox: "taches",
};

export function smartListFromSlug(slug: string): SmartListId | null {
  const found = (Object.entries(SLUGS) as [SmartListId, string][]).find(([, value]) => value === slug);
  return found && isSmartListId(found[0]) ? found[0] : null;
}

export function viewHref(view: TodoView): string {
  return view.kind === "smart" ? `/todo/${SLUGS[view.id]}` : `/todo/liste/${view.id}`;
}

export const isListId = (value: string) => /^[a-z0-9]{1,64}$/i.test(value);

/** Key of the cookie keeping a smart list's sort (lists keep theirs in the database). */
export const sortCookieName = (id: SmartListId) => `todo_tri_${id.replace("-", "_")}`;

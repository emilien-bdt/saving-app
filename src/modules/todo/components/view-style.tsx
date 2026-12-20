import { CalendarDays, CircleCheckBig, House, Infinity as AllIcon, List, Star, Sun, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import type { SmartListId } from "../domain/views";
import type { ListItem } from "../view-models";

/** Icon and accent (theme tokens only) of each smart list. */
export const SMART_STYLE: Record<SmartListId, { icon: (className: string) => ReactNode; text: string }> = {
  "my-day": { icon: (c) => <Sun className={c} aria-hidden />, text: "text-primary" },
  important: { icon: (c) => <Star className={c} aria-hidden />, text: "text-destructive" },
  planned: { icon: (c) => <CalendarDays className={c} aria-hidden />, text: "text-positive" },
  assigned: { icon: (c) => <UserRound className={c} aria-hidden />, text: "text-positive" },
  all: { icon: (c) => <AllIcon className={c} aria-hidden />, text: "text-warning" },
  completed: { icon: (c) => <CircleCheckBig className={c} aria-hidden />, text: "text-muted-foreground" },
  inbox: { icon: (c) => <House className={c} aria-hidden />, text: "text-primary" },
};

/** Emoji of the list, or a list icon in its colour. */
export function ListGlyph({ list, className = "size-5" }: { list: Pick<ListItem, "emoji" | "color">; className?: string }) {
  if (list.emoji) return <span className="inline-flex w-5 shrink-0 justify-center text-[18px] leading-none" aria-hidden>{list.emoji}</span>;
  return <List className={`${className} shrink-0`} style={{ color: list.color }} aria-hidden />;
}

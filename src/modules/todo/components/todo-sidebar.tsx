"use client";

import { ChevronRight, FolderClosed, FolderPlus, MoreHorizontal, Plus, Search, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { ios } from "@/shared/ui/ios";
import { viewHref } from "../domain/view-route";
import { SMART_LISTS, type SmartListId } from "../domain/views";
import type { GroupItem, ListItem } from "../view-models";
import { GroupEditor } from "./group-editor";
import { ListEditor } from "./list-editor";
import { PushToggle } from "./push-toggle";
import { ListGlyph, SMART_STYLE } from "./view-style";

type Props = {
  lists: readonly ListItem[];
  groups: readonly GroupItem[];
  counts: Record<SmartListId, number>;
  /** Smart lists not worth showing (e.g. "Attribuées à moi" without a household). */
  hidden: readonly SmartListId[];
  /** VAPID public key; null = notifications not set up on the server. */
  pushKey: string | null;
};

const rowClass =
  "flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left text-[17px] transition-colors active:bg-muted md:min-h-10 md:rounded-lg md:px-3 md:text-[15px] md:hover:bg-muted aria-[current=page]:md:bg-primary/12 aria-[current=page]:md:font-semibold";

function Row({ href, active, icon, label, count, aside }: { href: string; active: boolean; icon: ReactNode; label: string; count: number; aside?: ReactNode }) {
  return (
    <li>
      <Link href={href} aria-current={active ? "page" : undefined} className={rowClass}>
        {icon}
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {aside}
        {count > 0 ? <span className="text-[15px] text-muted-foreground tabular-nums md:text-[13px]">{count}</span> : null}
        <ChevronRight className="size-4 text-muted-foreground/50 md:hidden" aria-hidden />
      </Link>
    </li>
  );
}

/** Smart lists, then the person's folders and lists, + new list / folder; search on top. */
export function TodoSidebar({ lists, groups, counts, hidden, pushKey }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [editor, setEditor] = useState<{ kind: "list"; groupId: string | null } | { kind: "group"; group: GroupItem | null } | null>(null);
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const [query, setQuery] = useState("");

  const isActive = (href: string) => pathname === href || (href === "/todo/ma-journee" && pathname === "/todo");
  const listRow = (list: ListItem) => {
    const href = viewHref({ kind: "list", id: list.id });
    return (
      <Row
        key={list.id}
        href={href}
        active={isActive(href)}
        icon={<ListGlyph list={list} />}
        label={list.name}
        count={list.openCount}
        aside={list.shared ? <Users className="size-4 text-muted-foreground" aria-label="Partagée avec le foyer" /> : null}
      />
    );
  };
  const ungrouped = lists.filter((list) => list.groupId === null || !groups.some((group) => group.id === list.groupId));

  return (
    <div className="pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:px-2 md:pt-4 md:pb-6">
      <div className="px-4 pt-5 pb-3 md:hidden">
        <h1 className="text-[34px] leading-[41px] font-bold tracking-tight">To do</h1>
      </div>
      <form
        role="search"
        className="px-4 pb-3 md:px-1"
        onSubmit={(event) => {
          event.preventDefault();
          if (query.trim()) router.push(`/todo/recherche?q=${encodeURIComponent(query.trim())}`);
        }}
      >
        <label className="flex h-9 items-center gap-2 rounded-[10px] bg-black/[0.06] px-2.5 text-muted-foreground dark:bg-white/[0.1]">
          <Search className="size-4 shrink-0" aria-hidden />
          <span className="sr-only">Rechercher une tâche</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher"
            enterKeyHint="search"
            className="h-full min-w-0 flex-1 bg-transparent text-[17px] text-foreground outline-none placeholder:text-muted-foreground md:text-[15px]"
          />
        </label>
      </form>

      <nav aria-label="Listes intelligentes" className="px-4 md:px-0">
        <ul className={`${ios.group} md:divide-y-0 md:rounded-none md:bg-transparent`}>
          {SMART_LISTS.filter((list) => !hidden.includes(list.id)).map((list) => {
            const href = viewHref({ kind: "smart", id: list.id });
            const style = SMART_STYLE[list.id];
            return (
              <Row
                key={list.id}
                href={href}
                active={isActive(href)}
                icon={<span className={style.text}>{style.icon("size-5")}</span>}
                label={list.label}
                count={list.id === "completed" ? 0 : counts[list.id]}
              />
            );
          })}
        </ul>
      </nav>

      <nav aria-label="Mes listes" className="mt-6 px-4 md:mt-3 md:border-t md:border-border md:px-0 md:pt-3">
        <h2 className={`${ios.sectionLabel} md:sr-only`}>Mes listes</h2>
        {groups.map((group) => {
          const inGroup = lists.filter((list) => list.groupId === group.id);
          const open = !closed.has(group.id);
          return (
            <div key={group.id} className="mb-3 md:mb-1">
              <div className="flex items-center">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() =>
                    setClosed((current) => {
                      const next = new Set(current);
                      if (next.has(group.id)) next.delete(group.id);
                      else next.add(group.id);
                      return next;
                    })
                  }
                  className="flex min-h-11 min-w-0 flex-1 items-center gap-2 px-1 text-left text-[15px] font-semibold md:min-h-9 md:px-3"
                >
                  <ChevronRight className={`size-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-90" : ""}`} aria-hidden />
                  <FolderClosed className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="truncate">{group.name}</span>
                  <span className="text-[13px] font-normal text-muted-foreground">{inGroup.length}</span>
                </button>
                <button type="button" aria-label={`Dossier ${group.name}`} onClick={() => setEditor({ kind: "group", group })} className={ios.iconButtonPlain}>
                  <MoreHorizontal className="size-[18px]" aria-hidden />
                </button>
              </div>
              {open ? (
                inGroup.length > 0 ? (
                  <ul className={`${ios.group} md:ml-4 md:divide-y-0 md:rounded-none md:bg-transparent`}>{inGroup.map(listRow)}</ul>
                ) : (
                  <button type="button" onClick={() => setEditor({ kind: "list", groupId: group.id })} className="px-4 py-1 text-[15px] text-primary md:px-9">
                    + Ajouter une liste ici
                  </button>
                )
              ) : null}
            </div>
          );
        })}
        {ungrouped.length > 0 ? <ul className={`${ios.group} md:divide-y-0 md:rounded-none md:bg-transparent`}>{ungrouped.map(listRow)}</ul> : null}
        {lists.length === 0 ? <p className="px-4 py-2 text-[15px] text-muted-foreground md:px-3">Crée des listes pour ranger tes tâches (Courses, Maison…).</p> : null}
      </nav>

      <div className="mt-3 flex items-center gap-1 px-4 md:px-1">
        <button
          type="button"
          onClick={() => setEditor({ kind: "list", groupId: null })}
          className="flex min-h-11 flex-1 items-center gap-2 rounded-xl px-1 text-[17px] text-primary active:opacity-60 md:min-h-10 md:px-2 md:text-[15px] md:hover:bg-muted"
        >
          <Plus className="size-5" aria-hidden />
          Nouvelle liste
        </button>
        <button type="button" aria-label="Nouveau dossier" title="Nouveau dossier" onClick={() => setEditor({ kind: "group", group: null })} className={ios.iconButton}>
          <FolderPlus className="size-[18px]" aria-hidden />
        </button>
      </div>

      {pushKey ? <PushToggle publicKey={pushKey} /> : null}

      {editor?.kind === "list" ? <ListEditor list={null} groups={groups} defaultGroupId={editor.groupId} onClose={() => setEditor(null)} /> : null}
      {editor?.kind === "group" ? <GroupEditor group={editor.group} onClose={() => setEditor(null)} /> : null}
    </div>
  );
}

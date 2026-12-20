"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/shared/ui/button";
import { ios } from "@/shared/ui/ios";
import { Sheet } from "@/shared/ui/sheet";
import { deleteList, saveList } from "../actions/lists";
import type { GroupItem, ListItem } from "../view-models";
import { LIST_COLORS } from "./colors";

const EMOJIS = ["🏠", "🛒", "💼", "📚", "🎁", "✈️", "💪", "🧹", "🍳", "💡", "🎉", "🐶", "🚗", "💶", "❤️", "🌱"] as const;

type Props = {
  /** null = new list (opened once created). */
  list: ListItem | null;
  groups: readonly GroupItem[];
  /** Folder of a new list (created from a folder's menu). */
  defaultGroupId?: string | null;
  onClose: () => void;
};

/** New list / list settings: name, emoji, colour, sharing with the household, delete. */
export function ListEditor({ list, groups, defaultGroupId = null, onClose }: Props) {
  const router = useRouter();
  const [name, setName] = useState(list?.name ?? "");
  const [emoji, setEmoji] = useState(list?.emoji ?? "");
  const [color, setColor] = useState<string>(list?.color ?? LIST_COLORS[6]);
  const [shared, setShared] = useState(list?.shared ?? false);
  const [groupId, setGroupId] = useState(list ? (list.groupId ?? "") : (defaultGroupId ?? ""));
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();
  const nameRef = useRef<HTMLInputElement>(null);

  const submit = () =>
    startTransition(async () => {
      const result = await saveList(list?.id ?? null, { name, emoji, color, shared, groupId: groupId || null });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onClose();
      if (!list && result.id) router.push(`/todo/liste/${result.id}`);
    });

  const remove = () =>
    startTransition(async () => {
      if (!list) return;
      const result = await deleteList(list.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onClose();
      router.push("/todo/taches");
    });

  return (
    <Sheet title={list ? "Modifier la liste" : "Nouvelle liste"} onClose={onClose} initialFocus={nameRef}>
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="flex gap-2">
          <label htmlFor="list-emoji" className="sr-only">
            Emoji
          </label>
          <input
            id="list-emoji"
            value={emoji}
            onChange={(event) => setEmoji(event.target.value)}
            placeholder="🙂"
            maxLength={16}
            className={`${ios.field} w-14 shrink-0 px-0 text-center text-[22px]`}
          />
          <label htmlFor="list-name" className="sr-only">
            Nom de la liste
          </label>
          <input
            id="list-name"
            ref={nameRef}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Nom de la liste"
            maxLength={60}
            autoComplete="off"
            enterKeyHint="done"
            aria-invalid={error ? true : undefined}
            className={ios.field}
          />
        </div>
        <div className="-mx-1 flex flex-wrap gap-1" role="group" aria-label="Emojis proposés">
          {EMOJIS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={emoji === value}
              onClick={() => setEmoji(emoji === value ? "" : value)}
              className="inline-flex size-10 items-center justify-center rounded-xl text-[20px] active:scale-90 aria-pressed:bg-primary/15"
            >
              {value}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Couleur">
          {LIST_COLORS.map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={color === value}
              aria-label={`Couleur ${value}`}
              onClick={() => setColor(value)}
              className="size-8 rounded-full ring-offset-2 ring-offset-card aria-checked:ring-2 aria-checked:ring-foreground"
              style={{ backgroundColor: value }}
            />
          ))}
        </div>
        {!list || list.mine ? (
          <label className="flex min-h-11 items-center justify-between gap-3 text-[15px]">
            <span>
              Partager avec le foyer
              <span className="block text-[13px] text-muted-foreground">Les membres de ton foyer voient, cochent et se voient attribuer ses tâches.</span>
            </span>
            <input type="checkbox" role="switch" checked={shared} onChange={(event) => setShared(event.target.checked)} className="ios-switch" />
          </label>
        ) : (
          <p className={ios.hint}>Liste partagée par un membre du foyer.</p>
        )}
        {groups.length > 0 && (!list || list.mine) ? (
          <label className="flex min-h-11 items-center justify-between gap-3 text-[15px]">
            Dossier
            <select value={groupId} onChange={(event) => setGroupId(event.target.value)} className="h-9 max-w-[60%] rounded-full bg-muted px-3 text-[15px]">
              <option value="">Aucun</option>
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {error ? <p className={ios.alertError}>{error}</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="lg" disabled={pending || name.trim() === ""} className="flex-1">
            {list ? "Enregistrer" : "Créer la liste"}
          </Button>
          {list ? (
            confirmDelete ? (
              <Button type="button" size="lg" variant="destructive" disabled={pending} onClick={remove}>
                Supprimer la liste ?
              </Button>
            ) : (
              <Button type="button" size="lg" variant="ghost" disabled={pending} onClick={() => setConfirmDelete(true)}>
                Supprimer
              </Button>
            )
          ) : null}
        </div>
        {confirmDelete ? <p className={ios.hint}>Ses tâches ne sont pas supprimées : elles retournent dans « Tâches ».</p> : null}
      </form>
    </Sheet>
  );
}

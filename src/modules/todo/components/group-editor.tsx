"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/shared/ui/button";
import { ios } from "@/shared/ui/ios";
import { Sheet } from "@/shared/ui/sheet";
import { deleteGroup, saveGroup } from "../actions/lists";
import type { GroupItem } from "../view-models";

/** New folder / rename or delete a folder (its lists stay, outside any folder). */
export function GroupEditor({ group, onClose }: { group: GroupItem | null; onClose: () => void }) {
  const [name, setName] = useState(group?.name ?? "");
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();
  const nameRef = useRef<HTMLInputElement>(null);
  const run = (action: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      const result = await action();
      if (result.ok) onClose();
      else setError(result.error ?? "Erreur");
    });

  return (
    <Sheet title={group ? "Dossier" : "Nouveau dossier"} onClose={onClose} initialFocus={nameRef}>
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(() => saveGroup(group?.id ?? null, name));
        }}
      >
        <label htmlFor="group-name" className="sr-only">
          Nom du dossier
        </label>
        <input
          id="group-name"
          ref={nameRef}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Nom du dossier (Maison, Travail…)"
          maxLength={60}
          autoComplete="off"
          enterKeyHint="done"
          className={ios.field}
        />
        <p className={ios.hint}>Range des listes dans le dossier depuis leurs réglages (« … » en haut d&apos;une liste) ou en les faisant glisser.</p>
        {error ? <p className={ios.alertError}>{error}</p> : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="lg" disabled={pending || name.trim() === ""} className="flex-1">
            {group ? "Renommer" : "Créer le dossier"}
          </Button>
          {group ? (
            confirmDelete ? (
              <Button type="button" size="lg" variant="destructive" disabled={pending} onClick={() => run(() => deleteGroup(group.id))}>
                Dissocier le dossier ?
              </Button>
            ) : (
              <Button type="button" size="lg" variant="ghost" disabled={pending} onClick={() => setConfirmDelete(true)}>
                Supprimer
              </Button>
            )
          ) : null}
        </div>
        {confirmDelete ? <p className={ios.hint}>Les listes du dossier sont gardées, hors dossier.</p> : null}
      </form>
    </Sheet>
  );
}

"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/shared/ui/button";
import { ios } from "@/shared/ui/ios";
import { Sheet } from "@/shared/ui/sheet";
import { deleteProject, saveProject, setProjectArchived } from "../../actions/projects";
import type { ActionResult } from "../../actions/transactions";
import { ICON_NAMES, PRESET_COLORS } from "../../domain/icons";
import type { ProjectOption } from "../../view-models";
import { AppearanceFields } from "../appearance-fields";

type Props = {
  /** null = new project. */
  project: ProjectOption | null;
  onClose: () => void;
  onCreated?: (id: string) => void;
  onDeleted?: () => void;
};

export function ProjectEditor({ project, onClose, onCreated, onDeleted }: Props) {
  const isNew = project === null;
  const [name, setName] = useState(project?.name ?? "");
  const [color, setColor] = useState<string>(project?.color ?? PRESET_COLORS[1]);
  const [icon, setIcon] = useState<string | null>(project ? project.icon : "gift");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();
  const nameRef = useRef<HTMLInputElement>(null);

  const run = (action: () => Promise<ActionResult>, done: (id?: string) => void) =>
    startTransition(async () => {
      const result = await action();
      if (result.ok) done(result.id);
      else {
        setErrors(result.fieldErrors);
        setFormError(result.error);
      }
    });

  return (
    <Sheet title={isNew ? "Nouveau projet" : "Modifier le projet"} onClose={onClose} initialFocus={nameRef}>
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(
            () => saveProject(project?.id ?? null, { name, color, icon }),
            (id) => (id && onCreated ? onCreated(id) : onClose()),
          );
        }}
      >
        <label className="grid gap-1.5 text-[13px] font-medium text-muted-foreground">
          Nom
          <input
            ref={nameRef}
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="off"
            placeholder="Noël 2026"
            aria-invalid={errors.name ? true : undefined}
            className={ios.field}
          />
          {errors.name ? <span className="text-sm text-destructive">{errors.name}</span> : null}
        </label>
        <AppearanceFields color={color} onColor={setColor} icon={icon} onIcon={setIcon} icons={ICON_NAMES} errors={errors} />
        {formError && !errors.name ? (
          <p role="alert" className="text-sm text-destructive">
            {formError}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center justify-end gap-2">
          {project ? (
            confirmDelete ? (
              <div className="mr-auto space-y-1.5 text-sm">
                <p>Supprimer le projet ? Ses opérations restent dans le journal.</p>
                <span className="flex gap-2">
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={pending}
                    onClick={() => run(() => deleteProject(project.id), () => (onDeleted ?? onClose)())}
                  >
                    Oui, supprimer
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                    Non
                  </Button>
                </span>
              </div>
            ) : (
              <span className="mr-auto flex gap-1">
                <Button type="button" variant="ghost" size="lg" disabled={pending} onClick={() => run(() => setProjectArchived(project.id, !project.archived), onClose)}>
                  {project.archived ? "Rouvrir" : "Terminer"}
                </Button>
                <Button type="button" variant="ghost" size="lg" className="text-destructive" onClick={() => setConfirmDelete(true)}>
                  Supprimer
                </Button>
              </span>
            )
          ) : null}
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "Enregistrement…" : isNew ? "Créer" : "Enregistrer"}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

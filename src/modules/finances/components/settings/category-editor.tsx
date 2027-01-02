"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/shared/ui/button";
import { ios } from "@/shared/ui/ios";
import { Sheet } from "@/shared/ui/sheet";
import { deleteCategory, saveCategory, setCategoryArchived } from "../../actions/categories";
import type { ActionResult } from "../../actions/transactions";
import { ICON_NAMES, PRESET_COLORS } from "../../domain/icons";
import type { CategoryKind } from "../../domain/types";
import type { CategorySettingsItem } from "../../view-models";
import { AppearanceFields } from "../appearance-fields";

const KINDS: { kind: CategoryKind; label: string }[] = [
  { kind: "EXPENSE", label: "Dépense" },
  { kind: "INCOME", label: "Revenu" },
];

type Props = {
  /** null = new category. */
  category: CategorySettingsItem | null;
  categories: CategorySettingsItem[];
  onClose: () => void;
};

export function CategoryEditor({ category, categories, onClose }: Props) {
  const isNew = category === null;
  const [name, setName] = useState(category?.name ?? "");
  const [kind, setKind] = useState<CategoryKind>(category?.kind ?? "EXPENSE");
  const [parentId, setParentId] = useState(category?.parentId ?? "");
  const [color, setColor] = useState<string>(category?.color ?? PRESET_COLORS[categories.length % PRESET_COLORS.length] ?? PRESET_COLORS[0]);
  const [icon, setIcon] = useState<string | null>(category?.icon ?? null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();
  const nameRef = useRef<HTMLInputElement>(null);

  const hasChildren = category ? categories.some((candidate) => candidate.parentId === category.id) : false;
  const parents = categories.filter(
    (candidate) =>
      !candidate.parentId && candidate.kind === kind && candidate.id !== category?.id && (!candidate.archived || candidate.id === category?.parentId),
  );

  const run = (action: () => Promise<ActionResult>) =>
    startTransition(async () => {
      const result = await action();
      if (result.ok) onClose();
      else {
        setErrors(result.fieldErrors);
        setFormError(result.error);
      }
    });

  return (
    <Sheet title={isNew ? "Nouvelle catégorie" : `Modifier ${category.name}`} onClose={onClose} initialFocus={nameRef}>
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(() => saveCategory(category?.id ?? null, { name, kind, parentId: parentId || null, color, icon }));
        }}
      >
        <label className="grid gap-1.5 text-[13px] font-medium text-muted-foreground">
          Nom
          <input
            ref={nameRef}
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="off"
            placeholder="Cadeaux"
            aria-invalid={errors.name ? true : undefined}
            className={ios.field}
          />
          {errors.name ? <span className="text-sm text-destructive">{errors.name}</span> : null}
        </label>

        {isNew ? (
          <div className="grid grid-cols-2 rounded-[10px] bg-muted p-0.5" role="group" aria-label="Type">
            {KINDS.map((option) => (
              <button
                key={option.kind}
                type="button"
                aria-pressed={kind === option.kind}
                onClick={() => {
                  setKind(option.kind);
                  setParentId("");
                }}
                className="rounded-[8px] py-1.5 text-[13px] font-medium aria-pressed:bg-card aria-pressed:font-semibold aria-pressed:shadow-sm dark:aria-pressed:bg-input"
              >
                {option.label}
              </button>
            ))}
          </div>
        ) : null}

        {hasChildren ? null : (
          <label className="grid gap-1.5 text-[13px] font-medium text-muted-foreground">
            Rangée dans
            <select
              value={parentId}
              onChange={(event) => setParentId(event.target.value)}
              aria-invalid={errors.parentId ? true : undefined}
              className={ios.field}
            >
              <option value="">Aucune (catégorie principale)</option>
              {parents.map((parent) => (
                <option key={parent.id} value={parent.id}>
                  {parent.name}
                </option>
              ))}
            </select>
            {errors.parentId ? <span className="text-sm text-destructive">{errors.parentId}</span> : null}
          </label>
        )}

        <AppearanceFields color={color} onColor={setColor} icon={icon} onIcon={setIcon} icons={ICON_NAMES} errors={errors} />

        {formError ? (
          <p role="alert" className="text-sm text-destructive">
            {formError}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2">
          {category ? (
            confirmDelete ? (
              <span className="mr-auto flex items-center gap-2 text-sm">
                Supprimer ?
                <Button type="button" variant="destructive" size="sm" disabled={pending} onClick={() => run(() => deleteCategory(category.id))}>
                  Oui, supprimer
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                  Non
                </Button>
              </span>
            ) : (
              <span className="mr-auto flex gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  disabled={pending}
                  onClick={() => run(() => setCategoryArchived(category.id, !category.archived))}
                >
                  {category.archived ? "Désarchiver" : "Archiver"}
                </Button>
                {category.canDelete ? (
                  <Button type="button" variant="ghost" size="lg" className="text-destructive" onClick={() => setConfirmDelete(true)}>
                    Supprimer
                  </Button>
                ) : null}
              </span>
            )
          ) : null}
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "Enregistrement…" : isNew ? "Ajouter" : "Enregistrer"}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

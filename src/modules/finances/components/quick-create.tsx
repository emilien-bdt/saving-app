"use client";

import { Plus, X } from "lucide-react";
import { useState, useTransition } from "react";
import type { ActionResult } from "../actions/transactions";

type Props = {
  /** Text of the chip, e.g. « Nouvelle ». */
  label: string;
  /** What is being created, e.g. « Nom de la catégorie ». */
  placeholder: string;
  create: (name: string) => Promise<ActionResult>;
  onCreated: (id: string) => void;
  /** The phone's keyboard opens or closes (the entry sheet hides its keypad meanwhile). */
  onTyping?: (typing: boolean) => void;
};

/**
 * « + Nouvelle » chip at the end of a list of choices: creates a category or a project from its name
 * alone, without leaving the entry (colour and icon can be changed later).
 */
export function QuickCreate({ label, placeholder, create, onCreated, onTyping }: Props) {
  const [name, setName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const close = () => {
    setName(null);
    setError(null);
    onTyping?.(false);
  };
  const submit = () =>
    startTransition(async () => {
      if (!name?.trim()) return close();
      const result = await create(name);
      if (!result.ok) {
        setError(Object.values(result.fieldErrors)[0] ?? result.error);
        return;
      }
      if (result.id) onCreated(result.id);
      close();
    });

  if (name === null) {
    return (
      <button
        type="button"
        onClick={() => setName("")}
        className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-dashed border-input px-3 text-[14px] text-primary active:opacity-60"
      >
        <Plus className="size-4" aria-hidden />
        {label}
      </button>
    );
  }
  return (
    <div className="w-full basis-full">
      <div className="flex items-center gap-1.5">
        <input
          autoFocus
          autoComplete="off"
          enterKeyHint="done"
          aria-label={placeholder}
          placeholder={placeholder}
          maxLength={60}
          value={name}
          onFocus={() => onTyping?.(true)}
          onBlur={() => onTyping?.(false)}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            // Inside the entry form: Entrée creates, Échap closes this field only.
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            } else if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              close();
            } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
              event.stopPropagation();
            }
          }}
          aria-invalid={error ? true : undefined}
          className="h-10 min-w-0 flex-1 rounded-xl bg-muted px-3 text-[16px] text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/60 aria-invalid:ring-2 aria-invalid:ring-destructive"
        />
        <button
          type="button"
          disabled={pending}
          // Keeps the focus in the field: the sheet must not move under the finger.
          onMouseDown={(event) => event.preventDefault()}
          onClick={submit}
          className="h-10 shrink-0 rounded-xl bg-primary px-4 text-[14px] font-bold text-primary-foreground active:opacity-70 disabled:opacity-50"
        >
          {pending ? "…" : "Créer"}
        </button>
        <button
          type="button"
          aria-label="Annuler"
          onMouseDown={(event) => event.preventDefault()}
          onClick={close}
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground active:bg-muted"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      {error ? (
        <p role="alert" className="mt-1 px-1 text-[13px] text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

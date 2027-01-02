"use client";

import { Ellipsis } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { deleteTransaction, saveTransaction } from "../actions/transactions";
import { matchSuggestions } from "../domain/suggestions";
import {
  applySuggestion,
  changeType,
  emptyFormValues,
  formValuesToInput,
  type TransactionFormValues,
  valuesForNextEntry,
} from "../domain/transaction-form";
import type { TransactionFormOptions } from "../view-models";
import { CategoryIcon } from "./category-icon";
import { CategoryChips, ProjectChips } from "./choice-chips";

type Props = {
  /** Day of the journal the line was opened on ("AAAA-MM-JJ"). */
  dateIso: string;
  options: TransactionFormOptions;
  accountId: string;
  onClose: () => void;
  /** « Plus… »: the full form, with what is already typed. */
  onMore: (values: TransactionFormValues) => void;
  /** ↑ / ↓ on a keyboard: the line moves to the day above / below, with what is typed. */
  onMoveDay: (step: -1 | 1, values: TransactionFormValues) => void;
  /** What was typed on the day the line comes from. */
  draft?: TransactionFormValues;
};

type Added = { id: string; text: string };

const chip = "inline-flex h-9 items-center gap-1.5 rounded-full bg-muted px-3 text-[14px] active:opacity-60";
const field = "h-10 rounded-xl bg-muted px-3 text-[16px] outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/60";

/**
 * Quick line of the journal: label, amount, OK — the date is the day it was opened on.
 * It stays open after each entry, to catch up several operations of the same day.
 */
export function QuickEntry({ dateIso, options, accountId, onClose, onMore, onMoveDay, draft }: Props) {
  const [values, setValues] = useState<TransactionFormValues>(() =>
    draft ? { ...draft, date: dateIso } : emptyFormValues({ date: dateIso, accountId }),
  );
  const [categoryChosen, setCategoryChosen] = useState(Boolean(draft?.categoryId));
  const [labelFocused, setLabelFocused] = useState(false);
  const [panel, setPanel] = useState<"category" | "project" | "account" | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [added, setAdded] = useState<Added | null>(null);
  const [pending, startTransition] = useTransition();
  const labelRef = useRef<HTMLInputElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);

  const set = (changes: Partial<TransactionFormValues>) => setValues((current) => ({ ...current, ...changes }));
  const kindOf = (id: string) => options.categories.find((category) => category.id === id)?.kind;

  const accounts = options.accounts.filter((account) => !account.archived);
  const category = options.categories.find((item) => item.id === values.categoryId);
  const project = options.projects.find((item) => item.id === values.projectId);
  const account = accounts.find((item) => item.id === values.accountId);
  const suggestions = labelFocused ? matchSuggestions(options.suggestions, values.label, 6) : [];
  const isIncome = values.type === "INCOME";

  const submit = () =>
    startTransition(async () => {
      const result = await saveTransaction(null, formValuesToInput(values));
      if (!result.ok) {
        const messages = Object.values(result.fieldErrors);
        setErrors(messages.length > 0 ? messages : [result.error]);
        return;
      }
      setAdded(result.id ? { id: result.id, text: `${values.label.trim()} · ${isIncome ? "+" : "−"}${values.amount} €` } : null);
      setValues(valuesForNextEntry(values));
      setCategoryChosen(false);
      setPanel(null);
      setErrors([]);
      labelRef.current?.focus();
    });

  const undo = () =>
    startTransition(async () => {
      if (!added) return;
      const result = await deleteTransaction(added.id);
      if (result.ok) setAdded(null);
      else setErrors([result.error]);
    });

  return (
    <form
      aria-label="Saisie rapide"
      className="space-y-2 rounded-2xl bg-card p-2.5 ring-2 ring-primary ring-inset"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
        } else if ((event.key === "ArrowUp" || event.key === "ArrowDown") && event.target instanceof HTMLInputElement) {
          event.preventDefault();
          onMoveDay(event.key === "ArrowUp" ? -1 : 1, values);
        }
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={labelRef}
          autoFocus
          autoComplete="off"
          enterKeyHint="next"
          aria-label={isIncome ? "Source" : "Commerçant / libellé"}
          placeholder={isIncome ? "Source" : "Libellé"}
          value={values.label}
          onChange={(event) => set({ label: event.target.value })}
          onFocus={() => setLabelFocused(true)}
          onBlur={() => setTimeout(() => setLabelFocused(false), 150)}
          onKeyDown={(event) => {
            // « Suivant » of the phone keyboard, Entrée on a computer: on to the amount.
            if (event.key === "Enter" && values.amount.trim() === "") {
              event.preventDefault();
              amountRef.current?.focus();
            }
          }}
          className={`${field} w-full min-w-0 sm:w-auto sm:flex-1 sm:basis-36`}
        />
        <span className="inline-grid shrink-0 grid-cols-2 rounded-[10px] bg-muted p-0.5" role="group" aria-label="Dépense ou revenu">
          {(["EXPENSE", "INCOME"] as const).map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={values.type === type}
              aria-label={type === "EXPENSE" ? "Dépense" : "Revenu"}
              onClick={() => {
                setValues((current) => changeType(current, type, kindOf));
                setCategoryChosen(false);
              }}
              className={`h-9 w-8 rounded-[8px] text-[17px] font-bold tabular-nums text-muted-foreground aria-pressed:text-background ${
                type === "EXPENSE" ? "aria-pressed:bg-destructive" : "aria-pressed:bg-positive"
              }`}
            >
              {type === "EXPENSE" ? "−" : "+"}
            </button>
          ))}
        </span>
        <span className="flex min-w-0 flex-1 items-center gap-1.5 sm:flex-none">
          <input
            ref={amountRef}
            inputMode="decimal"
            autoComplete="off"
            enterKeyHint="done"
            aria-label="Montant"
            placeholder="0,00"
            value={values.amount}
            onChange={(event) => set({ amount: event.target.value })}
            className={`${field} w-full min-w-0 text-right font-bold tabular-nums sm:w-28`}
          />
          <span className="text-muted-foreground">€</span>
        </span>

        <div className="flex w-full min-w-0 items-center gap-1.5 sm:w-auto">
          <button
            type="button"
            aria-expanded={panel === "category"}
            onClick={() => setPanel(panel === "category" ? null : "category")}
            className={`${chip} max-w-[45%] shrink-0 ${category ? "font-semibold text-white" : "text-muted-foreground"}`}
            style={category ? { backgroundColor: category.color } : undefined}
          >
            {category ? <CategoryIcon icon={category.icon} className="size-4 shrink-0" /> : null}
            <span className="truncate">{category ? category.name.split(",")[0] : "Catégorie"}</span>
          </button>
          <button
            type="button"
            aria-label={project ? `Projet : ${project.name}` : "Projet"}
            aria-expanded={panel === "project"}
            onClick={() => setPanel(panel === "project" ? null : "project")}
            className={`${chip} shrink-0 max-sm:w-9 max-sm:justify-center max-sm:px-0 ${project ? "font-semibold text-white" : "text-muted-foreground"}`}
            style={project ? { backgroundColor: project.color } : undefined}
          >
            <CategoryIcon icon={project ? project.icon : "folder"} className="size-4 shrink-0" />
            <span className="hidden max-w-32 truncate sm:inline">{project?.name ?? "Projet"}</span>
          </button>
          <button
            type="button"
            aria-expanded={panel === "account"}
            onClick={() => setPanel(panel === "account" ? null : "account")}
            className={`${chip} min-w-0`}
          >
            <span className="truncate">{account?.name ?? "Compte"}</span>
          </button>
          <button
            type="button"
            aria-label="Plus d'options"
            onClick={() => onMore(values)}
            className={`${chip} shrink-0 text-muted-foreground max-sm:w-9 max-sm:justify-center max-sm:px-0`}
          >
            <Ellipsis className="size-4 sm:hidden" aria-hidden />
            <span className="hidden sm:inline">Plus…</span>
          </button>
          <button
            type="submit"
            disabled={pending}
            className="ml-auto inline-flex h-9 shrink-0 items-center rounded-full bg-primary px-4 text-[14px] font-bold text-primary-foreground active:opacity-70 disabled:opacity-50"
          >
            {pending ? "…" : "OK"}
          </button>
        </div>
      </div>

      {suggestions.length > 0 ? (
        <ul className="-mx-2.5 flex gap-1.5 overflow-x-auto px-2.5 pb-0.5" aria-label="Libellés habituels">
          {suggestions.map((suggestion) => (
            <li key={suggestion.labelKey} className="shrink-0">
              <button
                type="button"
                // The field keeps the focus (and the phone its keyboard) until the amount takes over.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  setValues((current) => applySuggestion(current, suggestion, categoryChosen));
                  amountRef.current?.focus();
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border bg-popover px-3 text-[14px] active:bg-muted"
              >
                <span className="font-medium">{suggestion.label}</span>
                <span className="text-xs text-muted-foreground">
                  {options.categories.find((item) => item.id === suggestion.categoryId)?.name.split(",")[0] ?? ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {panel === "category" ? (
        <CategoryChips
          categories={options.categories}
          kind={isIncome ? "INCOME" : "EXPENSE"}
          value={values.categoryId}
          onChange={(categoryId) => {
            set({ categoryId });
            setCategoryChosen(true);
            setPanel(null);
            (values.label.trim() === "" ? labelRef : amountRef).current?.focus();
          }}
        />
      ) : panel === "project" ? (
        <div className="space-y-1.5">
          <p className="px-1 text-[13px] text-muted-foreground">Pour quelle occasion ? (facultatif)</p>
          <ProjectChips
            projects={options.projects}
            value={values.projectId}
            onChange={(projectId) => {
              set({ projectId });
              setPanel(null);
              (values.label.trim() === "" ? labelRef : amountRef).current?.focus();
            }}
          />
        </div>
      ) : panel === "account" ? (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Compte">
          {accounts.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={values.accountId === item.id}
              onClick={() => {
                set({ accountId: item.id });
                setPanel(null);
              }}
              className={`${chip} aria-pressed:bg-primary aria-pressed:font-semibold aria-pressed:text-primary-foreground`}
            >
              {item.displayName}
            </button>
          ))}
        </div>
      ) : null}

      {errors.length > 0 ? (
        <p role="alert" className="px-1 text-[13px] text-destructive">
          {errors.join(" · ")}
        </p>
      ) : added ? (
        <p role="status" className="flex items-center justify-between gap-2 px-1 text-[13px] text-positive">
          <span className="min-w-0 truncate">Ajouté : {added.text}</span>
          <button type="button" disabled={pending} onClick={undo} className="-my-1 shrink-0 rounded-lg px-2 py-1.5 font-semibold text-primary active:opacity-60">
            Annuler
          </button>
        </p>
      ) : null}
    </form>
  );
}

"use client";

import { Delete } from "lucide-react";
import { useMemo, useRef, useState, useTransition } from "react";
import { addDaysIso, todayIso } from "@/shared/lib/today";
import { Button } from "@/shared/ui/button";
import { deleteTransaction, saveTransaction } from "../actions/transactions";
import { matchSuggestions } from "../domain/suggestions";
import {
  type AmountKey,
  applySuggestion,
  changeDate,
  changeType,
  emptyFormValues,
  formValuesFromTransaction,
  formValuesToInput,
  pressAmountKey,
  type TransactionFormValues,
  valuesForNextEntry,
} from "../domain/transaction-form";
import type { TransactionType } from "../domain/types";
import type { TransactionFormOptions, TransactionItem } from "../view-models";
import { CategoryIcon } from "./category-icon";
import { Sheet } from "@/shared/ui/sheet";
// Classes of the keypad; every rule is scoped, so the sheet can also be opened outside the Finances pages.
import "./cockpit.css";

const TYPES: { type: TransactionType; label: string }[] = [
  { type: "EXPENSE", label: "Dépense" },
  { type: "INCOME", label: "Revenu" },
  { type: "TRANSFER", label: "Virement" },
];

/** Keypad of the phone, row by row; « submit » spans the last three rows of the 4th column. */
const KEYPAD: readonly (AmountKey | "submit" | "continue")[] = ["1", "2", "3", "back", "4", "5", "6", "submit", "7", "8", "9", ",", "0", "continue"];

const inputClass =
  "h-11 w-full rounded-xl bg-muted px-3.5 text-[17px] text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/60 aria-invalid:ring-2 aria-invalid:ring-destructive disabled:opacity-50";

type Props = {
  /** null = new transaction. */
  transaction: TransactionItem | null;
  options: TransactionFormOptions;
  defaultDate: string;
  onClose: () => void;
  /** New entry started elsewhere (quick line of the journal): what was already typed or chosen. */
  initialValues?: Partial<TransactionFormValues>;
};

function FieldError({ message }: { message: string | undefined }) {
  return message ? <p className="text-sm text-destructive">{message}</p> : null;
}

export function TransactionEditor({ transaction, options, defaultDate, onClose, initialValues }: Props) {
  const isNew = transaction === null;
  const [values, setValues] = useState<TransactionFormValues>(() =>
    transaction
      ? formValuesFromTransaction(transaction)
      : { ...emptyFormValues({ date: defaultDate, accountId: options.defaultAccountId ?? "" }), ...initialValues },
  );
  const [categoryChosen, setCategoryChosen] = useState(!isNew || Boolean(initialValues?.categoryId));
  const [labelFocused, setLabelFocused] = useState(false);
  // The keypad makes room for the phone's keyboard while a text is being typed.
  const [typing, setTyping] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();
  const amountRef = useRef<HTMLInputElement>(null);

  const today = todayIso();
  const keptIds = new Set([transaction?.accountId, transaction?.toAccountId, transaction?.categoryId]);
  const kindOf = (id: string) => options.categories.find((category) => category.id === id)?.kind;

  const accounts = options.accounts.filter((account) => !account.archived || keptIds.has(account.id));
  const categoryChips = useMemo(
    () =>
      options.categories
        .filter(
          (category) =>
            category.kind === values.type &&
            !category.hasChildren &&
            (!category.archived || category.id === values.categoryId),
        )
        .sort((a, b) => b.usageCount - a.usageCount || a.name.localeCompare(b.name, "fr")),
    [options.categories, values.type, values.categoryId],
  );
  const suggestions = labelFocused ? matchSuggestions(options.suggestions, values.label) : [];

  const set = (changes: Partial<TransactionFormValues>) => setValues((current) => ({ ...current, ...changes }));

  const submit = (mode: "close" | "continue") =>
    startTransition(async () => {
      const result = await saveTransaction(transaction?.id ?? null, formValuesToInput(values));
      if (!result.ok) {
        setErrors(result.fieldErrors);
        setFormError(result.error);
        return;
      }
      if (mode === "close") {
        onClose();
        return;
      }
      setValues(valuesForNextEntry(values));
      setCategoryChosen(false);
      setErrors({});
      setFormError(null);
      setSavedCount((count) => count + 1);
      amountRef.current?.focus();
    });

  const remove = () =>
    startTransition(async () => {
      if (!transaction) return;
      const result = await deleteTransaction(transaction.id);
      if (result.ok) onClose();
      else setFormError(result.error);
    });

  return (
    <Sheet title={isNew ? "Nouvelle opération" : "Modifier l'opération"} onClose={onClose} initialFocus={amountRef}>
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit("close");
        }}
      >
        <div className="grid grid-cols-3 rounded-[10px] bg-muted p-0.5" role="group" aria-label="Type">
          {TYPES.map(({ type, label }) => (
            <button
              key={type}
              type="button"
              aria-pressed={values.type === type}
              onClick={() => setValues((current) => changeType(current, type, kindOf))}
              className="rounded-[8px] py-1.5 text-[13px] font-medium aria-pressed:bg-card aria-pressed:font-semibold aria-pressed:shadow-sm dark:aria-pressed:bg-input"
            >
              {label}
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="amount" className="sr-only">
            Montant
          </label>
          <div className="flex items-baseline gap-2">
            <output className="min-w-0 flex-1 truncate border-b py-1 text-[40px] leading-[48px] font-bold tabular-nums sm:hidden" aria-live="polite">
              {values.amount === "" ? <span className="text-muted-foreground">0,00</span> : values.amount}
            </output>
            <input
              ref={amountRef}
              id="amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              value={values.amount}
              onChange={(event) => set({ amount: event.target.value })}
              aria-invalid={errors.amount ? true : undefined}
              className="hidden w-full border-b bg-transparent py-1 text-4xl font-bold tabular-nums outline-none aria-invalid:border-destructive sm:block"
            />
            <span className="text-2xl text-muted-foreground">€</span>
          </div>
          <FieldError message={errors.amount} />
        </div>

        <div className="relative">
          <label htmlFor="label" className="mb-1.5 block px-1 text-[13px] font-medium text-muted-foreground">
            {values.type === "INCOME" ? "Source" : values.type === "TRANSFER" ? "Libellé" : "Commerçant / libellé"}
          </label>
          <input
            id="label"
            autoComplete="off"
            value={values.label}
            onChange={(event) => set({ label: event.target.value })}
            onFocus={() => {
              setLabelFocused(true);
              setTyping(true);
            }}
            onBlur={() => {
              setTyping(false);
              setTimeout(() => setLabelFocused(false), 150);
            }}
            aria-invalid={errors.label ? true : undefined}
            className={inputClass}
          />
          {suggestions.length > 0 ? (
            <ul className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-xl bg-popover shadow-xl ring-1 ring-border">
              {suggestions.map((suggestion) => (
                <li key={suggestion.labelKey}>
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      setValues((current) => applySuggestion(current, suggestion, categoryChosen));
                      setLabelFocused(false);
                    }}
                    className="flex w-full justify-between px-3 py-2 text-left hover:bg-muted"
                  >
                    <span>{suggestion.label}</span>
                    <span className="text-sm text-muted-foreground">
                      {options.categories.find((category) => category.id === suggestion.categoryId)?.name ?? ""}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <FieldError message={errors.label} />
        </div>

        {values.type === "TRANSFER" ? (
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1.5 text-[13px] font-medium text-muted-foreground">
              De
              <select
                value={values.accountId}
                onChange={(event) => set({ accountId: event.target.value })}
                className={inputClass}
              >
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.displayName}
                  </option>
                ))}
              </select>
              <FieldError message={errors.accountId} />
            </label>
            <label className="grid gap-1.5 text-[13px] font-medium text-muted-foreground">
              Vers
              <select
                value={values.toAccountId ?? ""}
                onChange={(event) => set({ toAccountId: event.target.value || null })}
                aria-invalid={errors.toAccountId ? true : undefined}
                className={inputClass}
              >
                <option value="">Choisir…</option>
                {accounts
                  .filter((account) => account.id !== values.accountId)
                  .map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.displayName}
                    </option>
                  ))}
              </select>
              <FieldError message={errors.toAccountId} />
            </label>
          </div>
        ) : (
          <fieldset>
            <legend className="mb-1.5 px-1 text-[13px] font-medium text-muted-foreground">Catégorie</legend>
            <div className="flex flex-wrap gap-2">
              {categoryChips.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={values.categoryId === category.id}
                  onClick={() => {
                    set({ categoryId: category.id });
                    setCategoryChosen(true);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-muted px-3.5 text-[15px] aria-pressed:text-white"
                  style={values.categoryId === category.id ? { backgroundColor: category.color } : undefined}
                >
                  <CategoryIcon icon={category.icon} className="size-4" />
                  {/* « Courses, alimentation, repas travail » → « Courses »: the chips must fit a phone. */}
                  <span title={category.name}>{category.name.split(",")[0]}</span>
                </button>
              ))}
            </div>
            <FieldError message={errors.categoryId} />
          </fieldset>
        )}

        <div className="grid gap-1">
          <span className="px-1 text-[13px] font-medium text-muted-foreground">Date</span>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { label: "Aujourd'hui", date: today },
              { label: "Hier", date: addDaysIso(today, -1) },
            ].map((shortcut) => (
              <button
                key={shortcut.label}
                type="button"
                aria-pressed={values.date === shortcut.date && !values.dayUnknown}
                onClick={() => setValues((current) => changeDate({ ...current, dayUnknown: false }, shortcut.date))}
                className="inline-flex h-9 items-center rounded-full bg-muted px-3.5 text-[15px] aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              >
                {shortcut.label}
              </button>
            ))}
            <input
              type="date"
              aria-label="Date"
              value={values.date}
              onChange={(event) => event.target.value && setValues((current) => changeDate(current, event.target.value))}
              aria-invalid={errors.date ? true : undefined}
              className="h-9 rounded-full bg-muted px-3 text-[15px]"
            />
          </div>
          {values.dayUnknown ? (
            <p className="text-sm text-muted-foreground">Plusieurs jours dans le mois (import Excel).</p>
          ) : null}
          <FieldError message={errors.date} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          {values.type === "TRANSFER" ? null : (
            <label className="grid gap-1.5 text-[13px] font-medium text-muted-foreground">
              Compte
              <select
                value={values.accountId}
                onChange={(event) => set({ accountId: event.target.value })}
                aria-invalid={errors.accountId ? true : undefined}
                className={inputClass}
              >
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.displayName}
                  </option>
                ))}
              </select>
              <FieldError message={errors.accountId} />
            </label>
          )}
          <div className="grid gap-1.5 text-[13px] font-medium text-muted-foreground">
            Statut
            <button
              type="button"
              aria-pressed={values.status === "CLEARED"}
              onClick={() => set({ status: values.status === "CLEARED" ? "PLANNED" : "CLEARED" })}
              className="h-11 rounded-xl bg-muted text-base font-normal aria-pressed:bg-positive/15 aria-pressed:text-positive"
            >
              {values.status === "CLEARED" ? "✓ Pointée" : "Prévue"}
            </button>
          </div>
        </div>

        <details open={values.note !== ""}>
          <summary className="cursor-pointer text-sm text-muted-foreground">Note (facultatif)</summary>
          <textarea
            value={values.note}
            onChange={(event) => set({ note: event.target.value })}
            rows={2}
            onFocus={() => setTyping(true)}
            onBlur={() => setTyping(false)}
            aria-label="Note"
            className="mt-2 w-full rounded-xl bg-muted px-3.5 py-2.5 text-[17px] outline-none"
          />
          <FieldError message={errors.note} />
        </details>

        {formError ? (
          <p role="alert" className="text-sm text-destructive">
            {formError}
          </p>
        ) : savedCount > 0 ? (
          <p role="status" className="text-sm text-positive">
            {savedCount} transaction{savedCount > 1 ? "s" : ""} ajoutée{savedCount > 1 ? "s" : ""} ✓
          </p>
        ) : null}

        {/* Phone: the keypad types the amount and carries the actions; it stays at the bottom of the sheet. */}
        {typing ? null : (
          <div className="cockpit-keypad -mx-1 grid grid-cols-[1fr_1fr_1fr_1.15fr] gap-1.5 px-1 pt-2 sm:hidden" role="group" aria-label="Pavé numérique">
            {KEYPAD.map((key) =>
              key === "submit" ? (
                <button
                  key={key}
                  type="submit"
                  disabled={pending}
                  className="row-span-3 rounded-[0.65rem] bg-primary text-[15px] font-bold text-primary-foreground active:opacity-70 disabled:opacity-50"
                >
                  {pending ? "…" : isNew ? "Ajouter" : "Enregistrer"}
                </button>
              ) : key === "continue" ? (
                isNew ? (
                  <button
                    key={key}
                    type="button"
                    disabled={pending}
                    onClick={() => submit("continue")}
                    className="cockpit-key cockpit-key-text text-muted-foreground"
                  >
                    Ajouter et continuer
                  </button>
                ) : (
                  <span key={key} />
                )
              ) : (
                <button
                  key={key}
                  type="button"
                  aria-label={key === "back" ? "Effacer" : key === "," ? "Virgule" : key}
                  onClick={() => set({ amount: pressAmountKey(values.amount, key) })}
                  className="cockpit-key"
                >
                  {key === "back" ? <Delete className="size-5" aria-hidden /> : key}
                </button>
              ),
            )}
          </div>
        )}

        <div className={`flex flex-wrap items-center justify-end gap-2 ${isNew ? "hidden sm:flex" : ""}`}>
          {isNew ? (
            <Button type="button" variant="outline" size="lg" disabled={pending} onClick={() => submit("continue")}>
              Ajouter et continuer
            </Button>
          ) : confirmDelete ? (
            <span className="mr-auto flex items-center gap-2 text-sm">
              Supprimer ?
              <Button type="button" variant="destructive" size="sm" disabled={pending} onClick={remove}>
                Oui, supprimer
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                Non
              </Button>
            </span>
          ) : (
            <Button type="button" variant="ghost" size="lg" className="mr-auto text-destructive" onClick={() => setConfirmDelete(true)}>
              Supprimer
            </Button>
          )}
          <Button type="submit" size="lg" disabled={pending} className="hidden sm:inline-flex">
            {pending ? "Enregistrement…" : isNew ? "Ajouter" : "Enregistrer"}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

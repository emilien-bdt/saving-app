"use client";

import { Check, ListChecks, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useMemo, useState, useTransition } from "react";
import { formatCents } from "@/shared/lib/money";
import { todayIso } from "@/shared/lib/today";
import { assignProject } from "../actions/transactions";
import type { TransactionView } from "../domain/list-filters";
import type { TransactionFormValues } from "../domain/transaction-form";
import { clearingProgress, groupByDay, groupByLabel, signedAmountCents, withEmptyDays } from "../domain/transaction-list";
import type { ProjectOption, TransactionFormOptions, TransactionItem } from "../view-models";
import { formatDayHeading, formatSignedCents, formatTransactionAmount } from "./format";
import { FileSheet } from "./file-sheet";
import { QuickEntry } from "./quick-entry";
import { TransactionEditor } from "./transaction-editor";
import { TransactionRow } from "./transaction-row";

type Props = {
  transactions: TransactionItem[];
  view: TransactionView;
  viewToggle: ReactNode;
  /** Project being filled from its page: opens in selection mode, the ticked operations go in it. */
  fileInto: ProjectOption | null;
  options: TransactionFormOptions;
  /** Date proposed for a new entry (today, or the 1st of the displayed month). */
  defaultDate: string;
  /** « À pointer » block above the list (off when the list is already filtered by status). */
  clearing: boolean;
  /** Displayed month: "AAAA-MM" and its number of days. */
  month: { param: string; lastDay: number };
  /** A heading for every day of the month, even without operation (off when the list is filtered). */
  everyDay: boolean;
  /** Account of the quick line (the one the journal is filtered on, else the default one). */
  quickAccountId: string | null;
};

type EditorState = { key: number; transaction: TransactionItem | null; initialValues?: Partial<TransactionFormValues> };

export function TransactionsView({ transactions, view, viewToggle, fileInto, options, defaultDate, clearing, month, everyDay, quickAccountId }: Props) {
  const [editor, setEditor] = useState<EditorState | null>(null);
  // Day whose quick line is open ("AAAA-MM-JJ").
  const [quickDate, setQuickDate] = useState<string | null>(null);
  const [quickDraft, setQuickDraft] = useState<TransactionFormValues | undefined>(undefined);
  // Operations ticked to be filed together; kept when the month or the filters change.
  const [selected, setSelected] = useState<ReadonlyMap<string, TransactionItem> | null>(() => (fileInto ? new Map() : null));
  const [filing, setFiling] = useState(false);
  const [done, setDone] = useState<{ message: string; undo: () => Promise<string | null> } | null>(null);
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const open = (transaction: TransactionItem | null, initialValues?: Partial<TransactionFormValues>) =>
    setEditor((previous) => ({ key: (previous?.key ?? 0) + 1, transaction, initialValues }));

  const accounts = useMemo(() => new Map(options.accounts.map((account) => [account.id, account])), [options.accounts]);
  const categories = useMemo(
    () => new Map(options.categories.map((category) => [category.id, category])),
    [options.categories],
  );

  const projects = useMemo(() => new Map(options.projects.map((project) => [project.id, project])), [options.projects]);

  const today = todayIso();
  const selecting = selected !== null;
  const progress = useMemo(() => clearingProgress(transactions), [transactions]);
  const listed = clearing ? progress.rest : transactions;
  const days = useMemo(() => {
    const groups = groupByDay(listed);
    return everyDay && !selecting ? withEmptyDays(groups, month.param, month.lastDay, today) : groups;
  }, [listed, everyDay, selecting, month.param, month.lastDay, today]);
  const dayKeys = days.flatMap((group) => (group.dateIso ? [group.dateIso] : []));
  const moveQuick = (step: -1 | 1, values: TransactionFormValues) => {
    const next = quickDate ? dayKeys[dayKeys.indexOf(quickDate) + step] : undefined;
    if (!next) return;
    setQuickDraft(values);
    setQuickDate(next);
  };
  const openQuick = (dateIso: string | null) => {
    setQuickDraft(undefined);
    setQuickDate(dateIso);
  };
  const detailed = view === "detailed";

  const selectable = transactions.filter((transaction) => !transaction.computed && transaction.type !== "TRANSFER");
  const allSelected = selectable.length > 0 && selectable.every((transaction) => selected?.has(transaction.id));
  const startSelection = () => {
    openQuick(null);
    setDone(null);
    setSelected(new Map());
  };
  const stopSelection = () => {
    setSelectionError(null);
    if (fileInto) router.push(`/finances/projets/${fileInto.id}`);
    else setSelected(null);
  };
  const toggleAll = () => {
    const next = new Map(selected ?? []);
    for (const transaction of selectable) {
      if (allSelected) next.delete(transaction.id);
      else next.set(transaction.id, transaction);
    }
    setSelected(next);
  };
  const toggle = (transaction: TransactionItem) => {
    const next = new Map(selected ?? []);
    if (!next.delete(transaction.id)) next.set(transaction.id, transaction);
    setSelected(next);
  };
  const selectedItems = [...(selected?.values() ?? [])];
  const selectedCents = selectedItems.reduce((sum, item) => sum + signedAmountCents(item), 0);
  const fileSelection = () => {
    if (!fileInto) return setFiling(true);
    startTransition(async () => {
      const result = await assignProject(selectedItems.map((item) => item.id), fileInto.id);
      if (result.ok) router.push(`/finances/projets/${fileInto.id}`);
      else setSelectionError(result.error);
    });
  };

  const row = (transaction: TransactionItem, showDate = false) => (
    <TransactionRow
      key={transaction.id}
      showDate={showDate}
      transaction={transaction}
      account={accounts.get(transaction.accountId)}
      toAccount={transaction.toAccountId ? accounts.get(transaction.toAccountId) : undefined}
      category={transaction.categoryId ? categories.get(transaction.categoryId) : undefined}
      project={transaction.projectId ? projects.get(transaction.projectId) : undefined}
      selection={selected && !transaction.computed ? { checked: selected.has(transaction.id), onToggle: () => toggle(transaction) } : undefined}
      showAccount={transaction.accountId !== options.defaultAccountId}
      onOpen={() => open(transaction)}
    />
  );

  return (
    <div className={`space-y-4 ${selecting ? "pb-20" : ""}`}>
      <div className="flex min-h-9 items-center justify-between gap-2">
        {selecting ? (
          <button
            type="button"
            disabled={selectable.length === 0}
            onClick={toggleAll}
            className="inline-flex h-9 items-center rounded-lg px-2 text-[14px] font-semibold text-primary active:opacity-60 disabled:opacity-40"
          >
            {allSelected ? "Tout désélectionner" : "Tout sélectionner"}
          </button>
        ) : (
          <button
            type="button"
            disabled={selectable.length === 0}
            onClick={startSelection}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-[14px] font-semibold text-primary active:opacity-60 disabled:opacity-40"
          >
            <ListChecks className="size-4" aria-hidden />
            Sélectionner
          </button>
        )}
        <div>{viewToggle}</div>
      </div>

      {selecting && fileInto ? (
        <p className="px-2 text-[14px] text-muted-foreground">
          Touche les opérations à ranger dans <span className="font-semibold text-foreground">{fileInto.name}</span>. Tu peux changer de mois et de
          filtres, ta sélection est gardée.
        </p>
      ) : null}

      {selectionError ? (
        <p role="alert" className="px-2 text-sm text-destructive">
          {selectionError}
        </p>
      ) : null}

      {transactions.length === 0 && (selecting || !(everyDay && detailed)) ? (
        <div className="rounded-2xl border border-dashed border-input p-8 text-center text-muted-foreground">
          <p>Aucune opération.</p>
          <button type="button" onClick={() => open(null)} className="mt-2 text-[15px] font-medium text-primary">
            Ajouter une opération
          </button>
        </div>
      ) : null}

      {clearing && progress.totalCount > 0 ? (
        <section
          aria-label="À pointer"
          className={`overflow-hidden rounded-2xl border bg-card ${progress.toClear.length > 0 ? "border-warning/60" : ""}`}
        >
          <div className="flex items-center gap-2.5 px-3 pt-2.5 pb-1.5">
            {progress.toClear.length > 0 ? (
              <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-warning/20 text-xs font-bold text-warning tabular-nums">
                {progress.toClear.length}
              </span>
            ) : (
              <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-positive/20 text-positive">
                <Check className="size-3.5" strokeWidth={3} aria-hidden />
              </span>
            )}
            <h3 className="min-w-0 flex-1 truncate text-[15px] font-bold">{progress.toClear.length > 0 ? "À pointer" : "Tout est pointé"}</h3>
            <p className="shrink-0 text-xs text-muted-foreground">
              <span className="tabular-nums">
                {progress.clearedCount} sur {progress.totalCount}
              </span>{" "}
              pointée{progress.clearedCount > 1 ? "s" : ""}
              {progress.toClearCents !== 0 ? (
                <>
                  {" · "}
                  <span className="font-semibold text-foreground tabular-nums">{formatSignedCents(progress.toClearCents)}</span>
                </>
              ) : null}
            </p>
          </div>
          <div
            className="mx-3 mb-2 h-1.5 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="Opérations pointées"
            aria-valuemin={0}
            aria-valuemax={progress.totalCount}
            aria-valuenow={progress.clearedCount}
          >
            <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${(progress.clearedCount / progress.totalCount) * 100}%` }} />
          </div>
          {progress.toClear.length > 0 ? (
            <>
              <ul className="divide-y divide-border border-t">{progress.toClear.map((transaction) => row(transaction, true))}</ul>
              <p className="border-t px-3 py-1.5 text-xs text-muted-foreground sm:hidden">Balaie une ligne vers la droite pour la pointer.</p>
            </>
          ) : null}
        </section>
      ) : null}

      {detailed ? (
        <div className="space-y-3">
          {days.map((group) => {
            const { dateIso } = group;
            const heading = dateIso ? formatDayHeading(dateIso) : "Plusieurs jours dans le mois";
            const quick = dateIso !== null && quickDate === dateIso;
            const toggleQuick = (
              <button
                type="button"
                aria-label={quick ? "Fermer la saisie rapide" : `Ajouter une opération le ${heading.toLowerCase()}`}
                aria-expanded={quick}
                onClick={() => openQuick(quick ? null : dateIso)}
                className={`-my-2 inline-flex size-10 shrink-0 items-center justify-center rounded-full active:opacity-60 ${quick ? "text-primary" : ""}`}
              >
                <span className={`inline-flex size-7 items-center justify-center rounded-full ${quick ? "bg-primary text-primary-foreground" : "bg-muted text-primary"}`}>
                  {quick ? <X className="size-4" strokeWidth={2.5} aria-hidden /> : <Plus className="size-4" strokeWidth={2.5} aria-hidden />}
                </span>
              </button>
            );
            // A day without operation: one thin line, the whole of it opens the quick line.
            if (dateIso && group.items.length === 0 && !quick) {
              return (
                <button
                  key={group.key}
                  type="button"
                  aria-label={`Ajouter une opération le ${heading.toLowerCase()}`}
                  onClick={() => openQuick(dateIso)}
                  className="flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-dashed border-input pr-1.5 pl-3 text-left text-[13px] text-muted-foreground active:bg-muted"
                >
                  <span className="truncate">
                    {heading}
                    {dateIso === today ? " · aujourd'hui" : ""}
                  </span>
                  <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-primary">
                    <Plus className="size-4" strokeWidth={2.5} aria-hidden />
                  </span>
                </button>
              );
            }
            return (
              <section key={group.key} aria-label={heading}>
                <div className="flex items-center justify-between gap-2 pr-0.5 pb-1.5 pl-3">
                  <h3 className="cockpit-caption min-w-0 flex-1 truncate" style={quick ? { color: "var(--primary)" } : undefined}>
                    {heading}
                    {dateIso === today ? " · aujourd'hui" : ""}
                  </h3>
                  <span className="cockpit-caption shrink-0 tabular-nums">{group.netCents !== 0 ? formatSignedCents(group.netCents) : null}</span>
                  {dateIso && !selecting ? toggleQuick : null}
                </div>
                {quick && quickAccountId ? (
                  <div className={group.items.length > 0 ? "mb-2" : ""}>
                    <QuickEntry
                      key={dateIso}
                      dateIso={dateIso}
                      options={options}
                      accountId={quickAccountId}
                      draft={quickDraft}
                      onClose={() => openQuick(null)}
                      onMore={(values) => open(null, values)}
                      onMoveDay={moveQuick}
                    />
                  </div>
                ) : null}
                {group.items.length > 0 ? (
                  <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-card">{group.items.map((item) => row(item))}</ul>
                ) : null}
              </section>
            );
          })}
        </div>
      ) : listed.length === 0 ? null : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-card">
          {groupByLabel(listed).map((group) => {
            const category = group.categoryId ? categories.get(group.categoryId) : undefined;
            return (
              <li key={group.key}>
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-stretch gap-3 py-2 pr-4 pl-3 active:bg-muted [&::-webkit-details-marker]:hidden">
                    <span
                      className="w-1 shrink-0 rounded-full"
                      style={{ backgroundColor: category?.color ?? "var(--muted-foreground)" }}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1 py-0.5">
                      <span className="block truncate text-[15px] font-medium">
                        {group.label}
                        {group.items.length > 1 ? <span className="text-muted-foreground"> ×{group.items.length}</span> : null}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {category?.name.split(",")[0] ?? (group.type === "TRANSFER" ? "Virement" : "")}
                        {group.plannedCount > 0 ? ` · ${group.plannedCount} prévue(s)` : ""}
                      </span>
                    </span>
                    <span className={`shrink-0 self-center text-sm font-bold tabular-nums ${group.type === "INCOME" ? "text-positive" : ""}`}>
                      {formatTransactionAmount(group.totalCents, group.type)}
                    </span>
                  </summary>
                  <ul className="divide-y divide-border border-t bg-muted/40">{group.items.map((item) => row(item, true))}</ul>
                </details>
              </li>
            );
          })}
        </ul>
      )}

      {selecting ? (
        <div className="fixed inset-x-0 bottom-[calc(3.25rem+env(safe-area-inset-bottom)+0.5rem)] z-20 px-3 sm:bottom-6">
          <div className="mx-auto flex max-w-lg items-center gap-2 rounded-2xl border bg-popover p-2 pl-4 shadow-xl" role="toolbar" aria-label="Sélection">
            <p className="min-w-0 flex-1 leading-tight" aria-live="polite">
              <span className="block truncate text-[14px] font-bold">
                {selectedItems.length === 0 ? "Rien de choisi" : `${selectedItems.length} choisie${selectedItems.length > 1 ? "s" : ""}`}
              </span>
              <span className="block truncate text-xs text-muted-foreground tabular-nums">{formatCents(Math.abs(selectedCents))}</span>
            </p>
            <button type="button" onClick={stopSelection} className="h-11 shrink-0 rounded-xl px-3 text-[15px] font-medium text-muted-foreground active:opacity-60">
              Annuler
            </button>
            <button
              type="button"
              disabled={selectedItems.length === 0 || pending}
              onClick={fileSelection}
              className="h-11 shrink-0 rounded-xl bg-primary px-5 text-[15px] font-bold text-primary-foreground active:opacity-70 disabled:opacity-40"
            >
              {pending ? "…" : "Ranger"}
            </button>
          </div>
        </div>
      ) : null}

      {done ? (
        <div className="fixed inset-x-0 bottom-[calc(3.25rem+env(safe-area-inset-bottom)+0.5rem)] z-20 px-3 sm:bottom-6">
          <div role="status" className="mx-auto flex max-w-lg items-center gap-1 rounded-2xl border bg-popover p-2 pl-4 text-[14px] font-medium shadow-xl">
            <Check className="mr-1 size-4 shrink-0 text-positive" strokeWidth={3} aria-hidden />
          <span className="min-w-0 flex-1">{done.message}</span>
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const error = await done.undo();
                if (error) setSelectionError(error);
                setDone(null);
              })
            }
            className="h-9 shrink-0 rounded-lg px-2 font-semibold text-primary active:opacity-60"
          >
            Annuler
          </button>
          <button type="button" aria-label="Fermer" onClick={() => setDone(null)} className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg active:opacity-60">
            <X className="size-4" aria-hidden />
          </button>
          </div>
        </div>
      ) : null}

      {filing ? (
        <FileSheet
          items={selectedItems}
          options={options}
          onClose={() => setFiling(false)}
          onDone={(message, undo) => {
            setFiling(false);
            setSelected(null);
            setDone({ message, undo });
          }}
        />
      ) : null}

      {editor ? (
        <TransactionEditor
          key={editor.key}
          transaction={editor.transaction}
          options={options}
          defaultDate={defaultDate}
          initialValues={editor.initialValues}
          onClose={() => setEditor(null)}
        />
      ) : null}
    </div>
  );
}

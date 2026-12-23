"use client";

import { Check } from "lucide-react";
import { useMemo, useState } from "react";
import { todayIso } from "@/shared/lib/today";
import type { TransactionView } from "../domain/list-filters";
import { clearingProgress, groupByDay, groupByLabel } from "../domain/transaction-list";
import type { TransactionFormOptions, TransactionItem } from "../view-models";
import { formatDayHeading, formatSignedCents, formatTransactionAmount } from "./format";
import { TransactionEditor } from "./transaction-editor";
import { TransactionRow } from "./transaction-row";

type Props = {
  transactions: TransactionItem[];
  view: TransactionView;
  options: TransactionFormOptions;
  /** Date proposed for a new entry (today, or the 1st of the displayed month). */
  defaultDate: string;
  /** « À pointer » block above the list (off when the list is already filtered by status). */
  clearing: boolean;
};

type EditorState = { key: number; transaction: TransactionItem | null };

export function TransactionsView({ transactions, view, options, defaultDate, clearing }: Props) {
  const [editor, setEditor] = useState<EditorState | null>(null);
  const open = (transaction: TransactionItem | null) =>
    setEditor((previous) => ({ key: (previous?.key ?? 0) + 1, transaction }));

  const accounts = useMemo(() => new Map(options.accounts.map((account) => [account.id, account])), [options.accounts]);
  const categories = useMemo(
    () => new Map(options.categories.map((category) => [category.id, category])),
    [options.categories],
  );

  const today = todayIso();
  const progress = useMemo(() => clearingProgress(transactions), [transactions]);
  const listed = clearing ? progress.rest : transactions;

  const row = (transaction: TransactionItem, showDate = false) => (
    <TransactionRow
      key={transaction.id}
      showDate={showDate}
      transaction={transaction}
      account={accounts.get(transaction.accountId)}
      toAccount={transaction.toAccountId ? accounts.get(transaction.toAccountId) : undefined}
      category={transaction.categoryId ? categories.get(transaction.categoryId) : undefined}
      showAccount={transaction.accountId !== options.defaultAccountId}
      onOpen={() => open(transaction)}
    />
  );

  return (
    <div className="space-y-4">
      {transactions.length === 0 ? (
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

      {listed.length === 0 ? null : view === "detailed" ? (
        <div className="space-y-4">
          {groupByDay(listed).map((group) => (
            <section key={group.key} aria-label={group.dateIso ? formatDayHeading(group.dateIso) : "Plusieurs jours"}>
              <h3 className="cockpit-caption flex items-baseline justify-between gap-2 px-3 pb-1.5">
                <span className="truncate">
                  {group.dateIso ? formatDayHeading(group.dateIso) : "Plusieurs jours dans le mois"}
                  {group.dateIso === today ? " · aujourd'hui" : ""}
                </span>
                <span className="tabular-nums">{group.netCents !== 0 ? formatSignedCents(group.netCents) : null}</span>
              </h3>
              <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-card">{group.items.map((item) => row(item))}</ul>
            </section>
          ))}
        </div>
      ) : (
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

      {editor ? (
        <TransactionEditor
          key={editor.key}
          transaction={editor.transaction}
          options={options}
          defaultDate={defaultDate}
          onClose={() => setEditor(null)}
        />
      ) : null}
    </div>
  );
}

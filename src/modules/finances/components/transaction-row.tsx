"use client";

import { Check, Percent } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { setTransactionStatus } from "../actions/transactions";
import type { TransactionStatus } from "../domain/types";
import type { AccountOption, CategoryOption, ProjectOption, TransactionItem } from "../view-models";
import { formatDayShort, formatTransactionAmount } from "./format";
import { StatusToggle } from "./status-toggle";
import { SwipeToClear } from "./swipe-to-clear";

type Props = {
  transaction: TransactionItem;
  account: AccountOption | undefined;
  toAccount: AccountOption | undefined;
  category: CategoryOption | undefined;
  project?: ProjectOption;
  /** Selection mode: the row is ticked instead of opened (transfers cannot be). */
  selection?: { checked: boolean; onToggle: () => void };
  /** Account shown only when it is not the default one (or for transfers). */
  showAccount: boolean;
  /** Day shown in the row (« À pointer » block, where rows are not grouped by day). */
  showDate?: boolean;
  onOpen: () => void;
};

export function TransactionRow(props: Props) {
  if (props.transaction.computed) return <ComputedRow transaction={props.transaction} account={props.account} />;
  if (props.selection) return <SelectableRow {...props} selection={props.selection} />;
  return <StoredRow {...props} />;
}

/** Colour of the row: its category (grey for a transfer). */
function Mark({ color }: { color: string }) {
  return <span className="w-1 shrink-0 self-stretch rounded-full" style={{ backgroundColor: color }} aria-hidden />;
}

/** Daily interest computed by the app: read-only (rates are set in Paramètres › Comptes). */
function ComputedRow({ transaction, account }: Pick<Props, "transaction" | "account">) {
  const planned = transaction.status === "PLANNED";
  return (
    <li className="flex items-stretch gap-3 py-2 pr-2 pl-3">
      <Mark color="var(--positive)" />
      <span className="min-w-0 flex-1 py-0.5">
        <span className="block truncate text-[15px] font-medium">{transaction.label}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {[planned ? "à venir d'ici la fin du mois" : "calculés chaque jour", account?.displayName].filter(Boolean).join(" · ")}
        </span>
      </span>
      <span className={`shrink-0 self-center text-sm font-bold text-positive tabular-nums ${planned ? "opacity-60" : ""}`}>
        {formatTransactionAmount(transaction.amountCents, transaction.type)}
      </span>
      <span className="inline-flex size-11 shrink-0 items-center justify-center self-center text-muted-foreground" title="Calculé automatiquement">
        <Percent className="size-4" aria-hidden />
      </span>
    </li>
  );
}

/** Second line of a row: category, project, note, account, day. */
function detailsOf({ transaction, account, toAccount, category, project, showAccount, showDate }: Props): string {
  const isTransfer = transaction.type === "TRANSFER";
  const kind = isTransfer
    ? transaction.label.includes("→")
      ? "Virement interne"
      : `${account?.name ?? "?"} → ${toAccount?.name ?? "?"}`
    : (category?.name.split(",")[0] ?? "");
  return [
    kind,
    project?.name,
    transaction.note,
    isTransfer ? null : showAccount ? account?.displayName : null,
    showDate ? (transaction.dayUnknown ? "dans le mois" : formatDayShort(transaction.dateIso)) : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

const markColor = ({ transaction, category }: Props) =>
  transaction.type === "TRANSFER" ? "var(--muted-foreground)" : (category?.color ?? "var(--muted-foreground)");

function SelectableRow(props: Props & { selection: NonNullable<Props["selection"]> }) {
  const { transaction, selection } = props;
  const disabled = transaction.type === "TRANSFER";
  return (
    <li>
      <button
        type="button"
        role="checkbox"
        aria-checked={selection.checked}
        disabled={disabled}
        onClick={selection.onToggle}
        className="flex w-full items-stretch gap-3 py-2 pr-4 pl-3 text-left active:opacity-60 disabled:opacity-40 aria-checked:bg-primary/10"
      >
        <span
          className={`inline-flex size-6 shrink-0 items-center justify-center self-center rounded-full border-2 ${selection.checked ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}
          aria-hidden
        >
          {selection.checked ? <Check className="size-3.5" strokeWidth={3} /> : null}
        </span>
        <Mark color={markColor(props)} />
        <span className="min-w-0 flex-1 py-0.5">
          <span className="block truncate text-[15px] font-medium">{transaction.label}</span>
          <span className="block truncate text-xs text-muted-foreground">{detailsOf(props)}</span>
        </span>
        <span className={`shrink-0 self-center text-sm font-bold tabular-nums ${transaction.type === "INCOME" ? "text-positive" : ""}`}>
          {formatTransactionAmount(transaction.amountCents, transaction.type)}
        </span>
      </button>
    </li>
  );
}

function StoredRow(props: Props) {
  const { transaction, onOpen } = props;
  const [status, setOptimisticStatus] = useOptimistic(transaction.status);
  const [, startTransition] = useTransition();
  const cleared = status === "CLEARED";
  const setStatus = (next: TransactionStatus) =>
    startTransition(async () => {
      setOptimisticStatus(next);
      await setTransactionStatus(transaction.id, next);
    });

  return (
    <li>
      <SwipeToClear enabled={!cleared} onClear={() => setStatus("CLEARED")}>
        <div className="flex items-stretch pl-3">
          <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-stretch gap-3 py-2 text-left active:opacity-60">
            <Mark color={markColor(props)} />
            <span className="min-w-0 flex-1 py-0.5">
              <span className="block truncate text-[15px] font-medium">{transaction.label}</span>
              <span className="block truncate text-xs text-muted-foreground">{detailsOf(props)}</span>
            </span>
            <span
              className={`shrink-0 self-center text-sm font-bold tabular-nums ${transaction.type === "INCOME" ? "text-positive" : ""} ${cleared ? "" : "opacity-60"}`}
            >
              {formatTransactionAmount(transaction.amountCents, transaction.type)}
            </span>
          </button>
          <span className="flex shrink-0 items-center pr-0.5">
            <StatusToggle cleared={cleared} onToggle={() => setStatus(cleared ? "PLANNED" : "CLEARED")} />
          </span>
        </div>
      </SwipeToClear>
    </li>
  );
}

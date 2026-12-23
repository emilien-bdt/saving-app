"use client";

import { Percent } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { setTransactionStatus } from "../actions/transactions";
import type { TransactionStatus } from "../domain/types";
import type { AccountOption, CategoryOption, TransactionItem } from "../view-models";
import { formatDayShort, formatTransactionAmount } from "./format";
import { StatusToggle } from "./status-toggle";
import { SwipeToClear } from "./swipe-to-clear";

type Props = {
  transaction: TransactionItem;
  account: AccountOption | undefined;
  toAccount: AccountOption | undefined;
  category: CategoryOption | undefined;
  /** Account shown only when it is not the default one (or for transfers). */
  showAccount: boolean;
  /** Day shown in the row (« À pointer » block, where rows are not grouped by day). */
  showDate?: boolean;
  onOpen: () => void;
};

export function TransactionRow(props: Props) {
  if (props.transaction.computed) return <ComputedRow transaction={props.transaction} account={props.account} />;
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

function StoredRow({ transaction, account, toAccount, category, showAccount, showDate, onOpen }: Props) {
  const [status, setOptimisticStatus] = useOptimistic(transaction.status);
  const [, startTransition] = useTransition();
  const cleared = status === "CLEARED";
  const setStatus = (next: TransactionStatus) =>
    startTransition(async () => {
      setOptimisticStatus(next);
      await setTransactionStatus(transaction.id, next);
    });

  const isTransfer = transaction.type === "TRANSFER";
  const kind = isTransfer
    ? transaction.label.includes("→")
      ? "Virement interne"
      : `${account?.displayName ?? "?"} → ${toAccount?.displayName ?? "?"}`
    : (category?.name.split(",")[0] ?? "");
  const details = [
    kind,
    transaction.note,
    isTransfer ? null : showAccount ? account?.displayName : null,
    showDate ? (transaction.dayUnknown ? "dans le mois" : formatDayShort(transaction.dateIso)) : null,
  ].filter(Boolean);

  return (
    <li>
      <SwipeToClear enabled={!cleared} onClear={() => setStatus("CLEARED")}>
        <div className="flex items-stretch pl-3">
          <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-stretch gap-3 py-2 text-left active:opacity-60">
            <Mark color={isTransfer ? "var(--muted-foreground)" : (category?.color ?? "var(--muted-foreground)")} />
            <span className="min-w-0 flex-1 py-0.5">
              <span className="block truncate text-[15px] font-medium">{transaction.label}</span>
              <span className="block truncate text-xs text-muted-foreground">{details.join(" · ")}</span>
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

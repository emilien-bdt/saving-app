import Link from "next/link";
import { formatCents } from "@/shared/lib/money";
import { ACCOUNT_GROUP_LABELS, type AccountGroup } from "../../domain/accounts";
import type { AccountGroupLine, Dashboard } from "../../domain/dashboard";
import type { TransactionFilters } from "../../domain/list-filters";
import { formatSignedCents } from "../format";
import { Sparkline } from "./sparkline";

/** One colour per block, from the theme's chart tokens. */
export const GROUP_COLORS: Record<AccountGroup, string> = {
  CHECKING: "var(--chart-4)",
  SAVINGS: "var(--chart-2)",
  POCKETS: "var(--chart-3)",
};

export type AccountHrefs = {
  group: (group: AccountGroup | null) => string;
  account: (id: string) => string;
};

type Props = { dashboard: Dashboard; filters: TransactionFilters; hrefs: AccountHrefs };

/** Name shown on the card: the account itself when the block has only one. */
export function groupTitle(line: AccountGroupLine): string {
  const only = line.accounts.length === 1 && line.group !== "POCKETS" ? line.accounts[0] : undefined;
  return only ? only.name : ACCOUNT_GROUP_LABELS[line.group];
}

export function isGroupSelected(line: AccountGroupLine, filters: TransactionFilters): boolean {
  return filters.group === line.group || line.accounts.some((account) => account.id === filters.accountId);
}

function GroupCard({ line, dashboard, filters, hrefs }: Props & { line: AccountGroupLine }) {
  const selected = isGroupSelected(line, filters);
  const color = GROUP_COLORS[line.group];
  const delta = line.balance.clearedCents - line.startCents;
  const planned = line.balance.projectedCents !== line.balance.clearedCents;
  const detailed = line.accounts.length > 1 || line.group === "POCKETS";
  const history = dashboard.history.filter((point) => point.hasData).map((point) => point.groupCents[line.group]);

  return (
    <li
      className={`relative w-[78%] max-w-80 shrink-0 rounded-2xl border border-l-4 bg-card p-3.5 pb-3 transition-shadow lg:w-auto lg:max-w-none ${selected ? "ring-2 ring-primary" : ""}`}
      style={{ borderLeftColor: color }}
    >
      {/* The whole card selects the block (again = every account). */}
      <Link
        href={hrefs.group(filters.group === line.group ? null : line.group)}
        scroll={false}
        aria-current={selected ? "true" : undefined}
        aria-label={`${groupTitle(line)} : ${formatCents(line.balance.clearedCents)}. ${selected ? "Voir tous les comptes" : "Voir ses opérations"}`}
        className="absolute inset-0 rounded-2xl"
      />
      <p className="cockpit-caption truncate">{groupTitle(line)}</p>
      <p className={`mt-1 truncate text-[26px] leading-8 font-bold tabular-nums ${line.balance.clearedCents < 0 ? "text-destructive" : ""}`}>
        {formatCents(line.balance.clearedCents)}
      </p>
      <Sparkline values={history} color={color} />
      <p className="mt-1.5 flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
        {planned ? (
          <>
            <span className="truncate">Prévu fin de mois</span>
            <span className="shrink-0 font-semibold text-foreground tabular-nums">{formatCents(line.balance.projectedCents)}</span>
          </>
        ) : (
          <>
            <span className="truncate">Depuis le début du mois</span>
            <span className={`shrink-0 font-semibold tabular-nums ${delta < 0 ? "text-destructive" : delta > 0 ? "text-positive" : ""}`}>
              {formatSignedCents(delta)}
            </span>
          </>
        )}
      </p>
      {detailed ? (
        <ul className="relative mt-2 hidden space-y-0.5 border-t pt-1.5 lg:block">
          {line.accounts.map((account) => (
            <li key={account.id}>
              <Link
                href={hrefs.account(account.id)}
                scroll={false}
                aria-current={filters.accountId === account.id ? "true" : undefined}
                className="-mx-1.5 flex min-h-8 items-center justify-between gap-2 rounded-lg px-1.5 text-[13px] active:bg-muted aria-[current=true]:bg-primary/12 aria-[current=true]:font-semibold"
              >
                <span className="truncate">{account.name}</span>
                <span className={`shrink-0 tabular-nums ${account.balance.clearedCents < 0 ? "text-destructive" : ""}`}>
                  {formatCents(account.balance.clearedCents)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

/**
 * Courant / Épargne / Pockets as instrument cards: a row to swipe on a phone, a column on a computer.
 * On a phone the cards keep one height: the accounts of the chosen block come under the row.
 */
export function GroupCards(props: Props) {
  const { dashboard, filters, hrefs } = props;
  const selected = dashboard.groups.find((line) => isGroupSelected(line, filters));
  const accounts = selected && (selected.accounts.length > 1 || selected.group === "POCKETS") ? selected.accounts : [];
  return (
    <>
      <ul className="cockpit-rail -mx-4 px-4 py-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0" aria-label="Comptes">
        {dashboard.groups.map((line) => (
          <GroupCard key={line.group} line={line} {...props} />
        ))}
      </ul>
      {accounts.length > 0 ? (
        <ul className="cockpit-rail -mx-4 mt-1.5 px-4 py-0.5 lg:hidden" aria-label={`Comptes : ${ACCOUNT_GROUP_LABELS[selected?.group ?? "CHECKING"]}`}>
          {accounts.map((account) => (
            <li key={account.id} className="shrink-0">
              <Link
                href={hrefs.account(account.id)}
                scroll={false}
                aria-current={filters.accountId === account.id ? "true" : undefined}
                className="flex h-11 items-center gap-2 rounded-xl border bg-card px-3 text-[13px] aria-[current=true]:ring-2 aria-[current=true]:ring-primary"
              >
                <span className="font-medium">{account.name}</span>
                <span className="font-bold tabular-nums">{formatCents(account.balance.clearedCents)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

/** The same blocks, tiny: shown in the sticky bar of a phone once the cards have scrolled away. */
export function GroupChips({ dashboard, filters, hrefs }: Props) {
  return (
    <ul className="flex gap-1.5" aria-label="Comptes">
      {dashboard.groups.map((line) => {
        const selected = isGroupSelected(line, filters);
        return (
          <li key={line.group} className="min-w-0 flex-1">
            <Link
              href={hrefs.group(filters.group === line.group ? null : line.group)}
              scroll={false}
              aria-current={selected ? "true" : undefined}
              className="block rounded-[10px] border border-l-[3px] bg-card px-2 py-1 aria-[current=true]:ring-2 aria-[current=true]:ring-primary"
              style={{ borderLeftColor: GROUP_COLORS[line.group] }}
            >
              <span className="block truncate text-[11px] font-semibold text-muted-foreground">{ACCOUNT_GROUP_LABELS[line.group]}</span>
              <span className="block truncate text-[13px] font-bold tabular-nums">{formatCents(line.balance.clearedCents)}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

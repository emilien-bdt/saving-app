import { lastDayOfMonth } from "../../domain/period";
import { FileUp } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { formatCents } from "@/shared/lib/money";
import { todayIso } from "@/shared/lib/today";
import { ios } from "@/shared/ui/ios";
import { requireSession } from "@/shared/auth/server";
import { getDashboard } from "../../data/dashboard";
import { getTransactionFormOptions } from "../../data/form-options";
import { getInterestTransactions } from "../../data/interest";
import { listMonthTransactions } from "../../data/transactions";
import type { AccountGroup } from "../../domain/accounts";
import {
  accountIdsOfGroup,
  groupParam,
  matchesListFilters,
  parseTransactionFilters,
  parseView,
  VIEW_COOKIE,
} from "../../domain/list-filters";
import { formatMonthParam, parseMonthParam } from "../../domain/month-param";
import { ExpensesCard } from "../analysis/expenses-card";
import { MonthGauge } from "../analysis/month-gauge";
import { formatSignedCents, monthName } from "../format";
import { MonthNav } from "../month-nav";
import { TransactionFilters } from "../transaction-filters";
import { TransactionsView } from "../transactions-view";
import { ViewToggle } from "../view-toggle";
import { type AccountHrefs, GroupChips, GroupCards, groupTitle, isGroupSelected } from "./group-cards";
import { JournalBar } from "./journal-bar";
import { Sparkline } from "./sparkline";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const RAIL_ID = "finances-comptes";

/**
 * « Mes comptes »: the accounts as instrument cards and, right under them, the journal of
 * the chosen account (or of all of them) with the operations to clear on top.
 */
export async function AccountsPage({ searchParams }: Props) {
  await requireSession();
  const params = await searchParams;
  const today = todayIso();
  const currentMonth = parseMonthParam(undefined, today);
  const month = parseMonthParam(params.mois, today);
  const monthParam = formatMonthParam(month);
  const filters = parseTransactionFilters(params);
  const view = parseView(params.vue, (await cookies()).get(VIEW_COOKIE)?.value);

  const options = await getTransactionFormOptions();
  const groupAccountIds = filters.group ? accountIdsOfGroup(filters.group, options.accounts) : [];
  const [{ dashboard }, stored, interest] = await Promise.all([
    getDashboard(month),
    listMonthTransactions(month, filters, groupAccountIds),
    getInterestTransactions(),
  ]);
  // Daily interest of the month (computed, read-only), one line per account.
  const transactions = [
    ...stored,
    ...interest.filter((item) => item.dateIso.startsWith(monthParam) && matchesListFilters(item, filters, groupAccountIds)),
  ];

  const isCurrentMonth = month.year === currentMonth.year && month.month === currentMonth.month;
  const defaultDate = isCurrentMonth ? today : `${monthParam}-01`;
  const plainParams = Object.fromEntries(
    Object.entries(params).flatMap(([key, value]) => (typeof value === "string" ? [[key, value]] : [])),
  );
  const hrefWith = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(plainParams);
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    const query = next.toString();
    return query ? `/finances?${query}` : "/finances";
  };
  const hrefs: AccountHrefs = {
    group: (group: AccountGroup | null) => hrefWith({ bloc: group ? groupParam(group) : null, compte: null }),
    account: (id: string) => hrefWith({ bloc: null, compte: filters.accountId === id ? null : id }),
  };

  // « Depuis le journal » on a project: operations are ticked here, then filed in it.
  const fileInto = options.projects.find((project) => project.id === params.ranger) ?? null;

  const selectedLine = dashboard.groups.find((line) => isGroupSelected(line, filters));
  const selectedName = filters.accountId
    ? (options.accounts.find((account) => account.id === filters.accountId)?.name ?? null)
    : selectedLine
      ? groupTitle(selectedLine)
      : null;
  const totals = dashboard.history.filter((point) => point.hasData).map((point) => point.totalCents);
  const trend = dashboard.trend.clearedCents;

  return (
    <main className={ios.pageWide}>
      <h1 className="sr-only">Mes comptes</h1>
      <div className="grid gap-4 lg:grid-cols-[19rem_minmax(0,1fr)] lg:items-start xl:grid-cols-[19rem_minmax(0,1fr)_22rem]">
        <section className="min-w-0 space-y-3 lg:sticky lg:top-28" aria-label="Comptes">
          <div className="flex justify-center lg:justify-start">
            <MonthNav month={month} currentMonth={currentMonth} params={plainParams} />
          </div>
          <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1 px-1">
            <div className="min-w-0">
              <p className="cockpit-caption">Total de mes comptes</p>
              <p className="truncate text-[32px] leading-10 font-bold tabular-nums">{formatCents(dashboard.total.clearedCents)}</p>
            </div>
            <p className={`pb-1.5 text-[13px] font-semibold ${trend < 0 ? "text-destructive" : "text-positive"}`}>
              <span className="tabular-nums">{formatSignedCents(trend)}</span> en {monthName(month.month)}
            </p>
          </div>
          <div id={RAIL_ID}>
            <GroupCards dashboard={dashboard} filters={filters} hrefs={hrefs} />
          </div>
          {totals.length > 1 ? (
            <div className="hidden rounded-2xl bg-card p-3.5 lg:block">
              <p className="cockpit-caption mb-2">Solde total sur 12 mois</p>
              <Sparkline values={totals} height={56} color="var(--primary)" />
            </div>
          ) : null}
        </section>

        <section className="min-w-0 space-y-2" aria-label="Journal">
          <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1">
            <h2 className="min-w-0 truncate text-[17px] font-bold">
              Journal{selectedName ? <span className="text-muted-foreground"> · {selectedName}</span> : null}
            </h2>
            <span className="flex items-center gap-1">
              {selectedName ? (
                <Link href={hrefs.group(null)} scroll={false} className="inline-flex h-9 items-center rounded-lg px-2 text-[13px] font-semibold text-primary active:opacity-60">
                  Tous les comptes
                </Link>
              ) : null}
              <Link
                href="/finances/import"
                className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-[13px] font-semibold text-primary active:opacity-60"
              >
                <FileUp className="size-4" aria-hidden />
                Importer
              </Link>
            </span>
          </header>
          <JournalBar watchId={RAIL_ID} compact={<GroupChips dashboard={dashboard} filters={filters} hrefs={hrefs} />}>
            <TransactionFilters filters={filters} accounts={options.accounts} categories={options.categories} projects={options.projects} />
          </JournalBar>
          <TransactionsView
            transactions={transactions}
            view={view}
            viewToggle={<ViewToggle view={view} />}
            fileInto={fileInto}
            options={options}
            defaultDate={defaultDate}
            clearing={filters.status === null}
            month={{ param: monthParam, lastDay: lastDayOfMonth(month) }}
            everyDay={!filters.group && !filters.accountId && !filters.categoryId && !filters.projectId && !filters.status && !filters.query}
            quickAccountId={filters.accountId ?? options.defaultAccountId}
          />
        </section>

        <aside className="hidden min-w-0 space-y-4 xl:block" aria-label="Analyse du mois">
          <MonthGauge dashboard={dashboard} />
          <ExpensesCard dashboard={dashboard} monthParam={monthParam} compact />
          <Link href={`/finances/analyse?mois=${monthParam}`} className="block text-center text-[13px] font-semibold text-primary">
            Toute l&apos;analyse du mois
          </Link>
        </aside>
      </div>
    </main>
  );
}

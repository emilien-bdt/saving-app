import { requireSession } from "@/shared/auth/server";
import { todayIso } from "@/shared/lib/today";
import { ios } from "@/shared/ui/ios";
import { getDashboard } from "../../data/dashboard";
import { formatMonthParam, parseMonthParam } from "../../domain/month-param";
import { MonthNav } from "../month-nav";
import { AccountsCard } from "./accounts-card";
import { ExpensesCard } from "./expenses-card";
import { HistoryChart } from "./history-chart";
import { KpiCards } from "./kpi-cards";
import { ShareLink } from "../share/share-link";
import { MonthGauge } from "./month-gauge";
import { IncomesCard, PlannedCard, TopMerchantsCard, TransfersCard } from "./side-cards";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** « Analyse »: the whole month on instruments (read-only). */
export async function AnalysisPage({ searchParams }: Props) {
  await requireSession();
  const params = await searchParams;
  const today = todayIso();
  const month = parseMonthParam(params.mois, today);
  const monthParam = formatMonthParam(month);
  const { dashboard, accountNames } = await getDashboard(month);

  return (
    <main className={`${ios.pageWide} space-y-4`}>
      <h1 className="sr-only">Analyse</h1>
      <div className="flex justify-center sm:justify-start">
        <MonthNav month={month} currentMonth={parseMonthParam(undefined, today)} params={{}} />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <MonthGauge dashboard={dashboard} />
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <KpiCards dashboard={dashboard} />
          <PlannedCard dashboard={dashboard} monthParam={monthParam} />
        </div>
        <ExpensesCard dashboard={dashboard} monthParam={monthParam} className="lg:col-span-2" />
        <AccountsCard dashboard={dashboard} />
        <HistoryChart history={dashboard.history} />
        <div className="min-w-0 space-y-4">
          <IncomesCard dashboard={dashboard} />
          <TransfersCard dashboard={dashboard} accountNames={accountNames} />
          <TopMerchantsCard dashboard={dashboard} />
        </div>
      </div>
      <ShareLink />
    </main>
  );
}

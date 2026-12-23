import { formatCents } from "@/shared/lib/money";
import { type Dashboard, monthGauge } from "../../domain/dashboard";
import { formatSignedCents } from "../format";

/** Half circle of radius 80: its length is the full scale of the dial. */
const ARC = "M20 100 A80 80 0 0 1 180 100";
const LENGTH = Math.PI * 80;

/**
 * The month on one dial: the incomes are the full scale, the needle shows what is spent
 * (darker = cleared, amber = once the planned operations have gone through).
 */
export function MonthGauge({ dashboard }: { dashboard: Dashboard }) {
  const { spent, planned } = monthGauge(dashboard.income, dashboard.expense);
  const trend = dashboard.trend.clearedCents;
  const dash = (share: number) => `${(LENGTH * share).toFixed(1)} ${LENGTH * 2}`;

  return (
    <section className="min-w-0 rounded-2xl bg-card p-4" aria-label="Tendance du mois">
      <div className="relative mx-auto max-w-64">
        <svg viewBox="0 0 200 110" className="block w-full" role="img" aria-labelledby="gauge-title">
          <title id="gauge-title">{`${Math.round(spent * 100)} % des revenus du mois dépensés, ${Math.round(planned * 100)} % avec les opérations prévues`}</title>
          <path d={ARC} fill="none" strokeWidth="14" strokeLinecap="round" className="stroke-muted" />
          {planned > spent ? (
            <path d={ARC} fill="none" strokeWidth="14" strokeLinecap="round" strokeDasharray={dash(planned)} className="stroke-warning opacity-60" />
          ) : null}
          {spent > 0 ? (
            <path d={ARC} fill="none" strokeWidth="14" strokeLinecap="round" strokeDasharray={dash(spent)} className="stroke-foreground" />
          ) : null}
        </svg>
        <div className="absolute inset-x-0 bottom-1 text-center">
          <p className="text-[11px] text-muted-foreground">Tendance du mois</p>
          <p className={`text-[22px] leading-7 font-bold tabular-nums ${trend < 0 ? "text-destructive" : "text-positive"}`}>
            {formatSignedCents(trend)}
          </p>
          {dashboard.trend.projectedCents !== trend ? (
            <p className="text-[11px] text-muted-foreground">
              prévu <span className="tabular-nums">{formatSignedCents(dashboard.trend.projectedCents)}</span>
            </p>
          ) : null}
        </div>
      </div>
      <div className="mt-2 flex justify-between gap-3 text-xs text-muted-foreground">
        <p>
          <span className="block text-[13px] font-bold text-foreground tabular-nums">{formatCents(dashboard.expense.clearedCents)}</span>
          dépensé · {Math.round(spent * 100)} %
        </p>
        <p className="text-right">
          <span className="block text-[13px] font-bold text-foreground tabular-nums">{formatCents(dashboard.income.projectedCents)}</span>
          revenus
        </p>
      </div>
    </section>
  );
}

import Link from "next/link";
import { formatCents } from "@/shared/lib/money";
import type { Dashboard } from "../../domain/dashboard";
import { formatSignedCents } from "../format";

const percent = (value: number) => `${Math.round(value * 100)} %`;

type Props = {
  dashboard: Dashboard;
  monthParam: string;
  /** Side column of « Mes comptes »: bars only, no detail under them. */
  compact?: boolean;
  className?: string;
};

/**
 * Where the money goes: one bar per top-level category (planned part lighter) with a tick
 * at the average of the 6 previous months; a row opens the journal on that category.
 */
export function ExpensesCard({ dashboard, monthParam, compact = false, className = "" }: Props) {
  const max = Math.max(...dashboard.expenses.flatMap((line) => [line.projectedCents, line.averageCents ?? 0]), 1);
  const delta = dashboard.expense.projectedCents - dashboard.previous.expenseCents;
  const hasAverage = dashboard.expenses.some((line) => line.averageCents !== null);

  return (
    <section className={`min-w-0 rounded-2xl bg-card p-4 ${className}`}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="cockpit-caption">Où part l&apos;argent</h2>
        {hasAverage ? (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="inline-block h-3 w-0.5 rounded-full bg-foreground" aria-hidden />
            moyenne 6 mois
          </p>
        ) : null}
      </div>
      {compact ? null : (
        <p className="mb-4 text-sm text-muted-foreground">
          <span className="font-bold text-foreground tabular-nums">{formatCents(dashboard.expense.projectedCents)}</span> dépensés
          {dashboard.previous.expenseCents > 0 ? (
            <span className={delta > 0 ? "text-destructive" : "text-positive"}>
              {" · "}
              <span className="tabular-nums">{formatSignedCents(delta)}</span> vs mois dernier
            </span>
          ) : null}
        </p>
      )}
      {dashboard.expenses.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucune dépense ce mois-ci.</p>
      ) : (
        <ul className={compact ? "space-y-2.5" : "space-y-4"}>
          {dashboard.expenses.map((line) => {
            const vsAverage = line.averageCents ? (line.projectedCents - line.averageCents) / line.averageCents : null;
            return (
              <li key={line.id}>
                <Link href={`/finances?mois=${monthParam}&categorie=${line.id}`} className="-mx-1.5 block rounded-lg px-1.5 py-0.5 hover:bg-muted/60 active:bg-muted">
                  <div className="flex items-baseline gap-2 text-sm">
                    <span className="min-w-0 flex-1 truncate font-medium">{line.name.split(",")[0]}</span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{percent(line.share)}</span>
                    <span className="w-[5.5rem] shrink-0 text-right font-bold tabular-nums">{formatCents(line.projectedCents)}</span>
                  </div>
                  <div className="relative mt-1.5 h-2.5 rounded-[3px] bg-muted">
                    <div className="flex h-full overflow-hidden rounded-[3px]" style={{ width: `${(line.projectedCents / max) * 100}%` }}>
                      <div className="h-full" style={{ backgroundColor: line.color, flexGrow: line.clearedCents }} />
                      <div className="h-full opacity-40" style={{ backgroundColor: line.color, flexGrow: line.projectedCents - line.clearedCents }} />
                    </div>
                    {line.averageCents ? (
                      <span
                        className="absolute -inset-y-1 w-0.5 rounded-full bg-foreground"
                        style={{ left: `calc(${(line.averageCents / max) * 100}% - 1px)` }}
                        title={`Moyenne des 6 mois précédents : ${formatCents(line.averageCents)}`}
                      />
                    ) : null}
                  </div>
                  {compact ? null : (
                    <div className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                      {line.children.length > 0
                        ? line.children.map((child) => (
                            <span key={child.id}>
                              {child.name.split(",")[0]} <span className="tabular-nums">{formatCents(child.cents)}</span>
                            </span>
                          ))
                        : line.topLabels.map((label) => (
                            <span key={label.label}>
                              {label.label}
                              {label.count > 1 ? ` ×${label.count}` : ""} <span className="tabular-nums">{formatCents(label.cents)}</span>
                            </span>
                          ))}
                      {vsAverage !== null && Math.abs(vsAverage) >= 0.1 ? (
                        <span className={vsAverage > 0 ? "text-destructive" : "text-positive"}>
                          {vsAverage > 0 ? "+" : "−"}
                          {percent(Math.abs(vsAverage))} vs moyenne
                        </span>
                      ) : null}
                    </div>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

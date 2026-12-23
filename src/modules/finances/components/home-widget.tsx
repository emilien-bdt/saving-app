import { Plus } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { QuickAddButton } from "@/shared/home/quick-add";
import { formatCents } from "@/shared/lib/money";
import { todayIso } from "@/shared/lib/today";
import { getDashboard } from "../data/dashboard";
import { parseMonthParam } from "../domain/month-param";
import { formatSignedCents } from "./format";

/** Home widget (screen on the fridge): total, the month's trend and expenses (same figures as Piloter), « + » to add one. */
export async function FinancesHomeWidget(): Promise<ReactNode> {
  const month = parseMonthParam(undefined, todayIso());
  const { dashboard } = await getDashboard(month);
  const { total, trend, expense } = dashboard;
  const spent = expense.clearedCents;
  const planned = Math.max(expense.projectedCents, spent);
  const percent = planned === 0 ? 0 : Math.round((spent / planned) * 100);
  const totalText = formatCents(total.clearedCents);

  return (
    <>
      <div className="fridge-lcd">
        <p className="text-[12px] text-muted-foreground">Total</p>
        <p className="fridge-figure" style={{ "--chars": totalText.length } as CSSProperties}>
          {totalText}
        </p>
        <p className={`truncate font-mono text-[13px] font-semibold tracking-tight ${trend.clearedCents < 0 ? "text-destructive" : "text-positive"}`}>
          {formatSignedCents(trend.clearedCents)}
          <span className="sr-only"> ce mois</span>
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-(--lcd-track)" aria-hidden>
          <div className="h-full rounded-full bg-current" style={{ width: `${percent}%` }} />
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 pl-0.5">
        <p className="min-w-0 text-[12px] leading-tight text-muted-foreground tabular-nums">
          <span className="block font-semibold text-foreground">{formatCents(spent)}</span>
          {planned > spent ? `dépensés sur ${formatCents(planned)}` : "dépensés"}
        </p>
        <QuickAddButton
          id="depense"
          label="Saisir une dépense"
          className="relative z-10 inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[#0f8a65] text-white after:absolute after:-inset-1 active:scale-95 dark:bg-[#b9f53d] dark:text-[#12171a]"
        >
          <Plus className="size-5" strokeWidth={2.6} aria-hidden />
        </QuickAddButton>
      </div>
    </>
  );
}

import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { formatCents } from "@/shared/lib/money";
import type { TransactionType } from "../domain/types";

/** "2026-11-03" → "Mardi 3 novembre", "2026-11-01" → "Dimanche 1er novembre". */
export function formatDayHeading(dateIso: string): string {
  const [year, month, day] = dateIso.split("-").map(Number);
  const date = new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
  const text = `${format(date, "EEEE", { locale: fr })} ${day === 1 ? "1er" : String(day)} ${format(date, "MMMM", { locale: fr })}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** 3 → "mars". */
export function monthName(month: number, style: "long" | "short" = "long"): string {
  return format(new Date(2000, month - 1, 1), style === "long" ? "MMMM" : "MMM", { locale: fr });
}

/** "+12,50 €" for an income, "−12,50 €" for an expense, "12,50 €" for a transfer. */
export function formatTransactionAmount(cents: number, type: TransactionType): string {
  const amount = formatCents(cents);
  if (type === "INCOME") return `+${amount}`;
  if (type === "EXPENSE") return `−${amount}`;
  return amount;
}

export function formatSignedCents(cents: number): string {
  return cents > 0 ? `+${formatCents(cents)}` : cents < 0 ? `−${formatCents(-cents)}` : formatCents(0);
}

/** 225 → "2,25 %" (no Intl: identical on the server and in the browser). */
export function formatRateBp(rateBp: number): string {
  return `${Math.floor(rateBp / 100)},${String(rateBp % 100).padStart(2, "0")} %`;
}

/** "2026-11-01" → "01/11/2026". */
export function formatDateFr(dateIso: string): string {
  const [year, month, day] = dateIso.split("-");
  return `${day}/${month}/${year}`;
}

/** "2026-12-24" → "jeu. 24 déc." */
export function formatDayShort(dateIso: string): string {
  const [year, month, day] = dateIso.split("-").map(Number);
  return format(new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1), "EEE d MMM", { locale: fr });
}

/** "2026-12" → "Décembre 2026". */
export function formatMonthHeading(month: string): string {
  const [year, number] = month.split("-").map(Number);
  const text = `${monthName(number ?? 1)} ${year}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Months covered: "Décembre 2026", "Nov. – déc. 2026", "Déc. 2026 – janv. 2027". */
export function formatPeriod(firstIso: string, lastIso: string): string {
  const [first, last] = [firstIso.slice(0, 7), lastIso.slice(0, 7)];
  if (first === last) return formatMonthHeading(first);
  const [firstYear, lastYear] = [first.slice(0, 4), last.slice(0, 4)];
  const short = (month: string) => monthName(Number(month.slice(5)), "short");
  const text = `${short(first)}${firstYear === lastYear ? "" : ` ${firstYear}`} – ${short(last)} ${lastYear}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

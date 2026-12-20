/** Repeat rules ("Répéter") of a task: next occurrence and French label. Dates are "AAAA-MM-JJ". */

export type RepeatUnit = "DAY" | "WEEK" | "MONTH" | "YEAR";

export type RepeatRule = {
  unit: RepeatUnit;
  /** Every `interval` units (1 = every day / week / month / year). */
  interval: number;
  /** WEEK only: 0 = Sunday … 6 = Saturday; empty = the due date's weekday. */
  weekdays: readonly number[];
};

const DAY_MS = 86_400_000;
const WORKDAYS = [1, 2, 3, 4, 5] as const;
const SHORT_WEEKDAYS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."] as const;

/** Presets of the "Répéter" menu, in order. */
export const REPEAT_PRESETS = {
  daily: { unit: "DAY", interval: 1, weekdays: [] },
  workdays: { unit: "WEEK", interval: 1, weekdays: WORKDAYS },
  weekly: { unit: "WEEK", interval: 1, weekdays: [] },
  monthly: { unit: "MONTH", interval: 1, weekdays: [] },
  yearly: { unit: "YEAR", interval: 1, weekdays: [] },
} as const satisfies Record<string, RepeatRule>;

const toMs = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const addDaysIso = (iso: string, days: number) => toIso(toMs(iso) + days * DAY_MS);
const weekdayOf = (iso: string) => new Date(toMs(iso)).getUTCDay();
/** Monday = 0 … Sunday = 6 (weeks start on Monday in France). */
const mondayIndex = (weekday: number) => (weekday + 6) % 7;

/** Same day of the month, clamped to the month's end (31/01 + 1 month → 28/02). */
function addMonthsIso(iso: string, months: number): string {
  const [year = 0, month = 1, day = 1] = iso.split("-").map(Number);
  const total = year * 12 + (month - 1) + months;
  const targetYear = Math.floor(total / 12);
  const targetMonth = total - targetYear * 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  return toIso(Date.UTC(targetYear, targetMonth, Math.min(day, lastDay)));
}

/** Weekdays in week order (Monday first), deduplicated; empty = none chosen. */
export function normalizeWeekdays(weekdays: readonly number[]): number[] {
  return [...new Set(weekdays.filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))].sort(
    (a, b) => mondayIndex(a) - mondayIndex(b),
  );
}

/** The occurrence right after `fromIso` (itself an occurrence, or any day for weekdays rules). */
export function nextRepeatIso(rule: RepeatRule, fromIso: string): string {
  const interval = Math.max(1, Math.floor(rule.interval));
  switch (rule.unit) {
    case "DAY":
      return addDaysIso(fromIso, interval);
    case "MONTH":
      return addMonthsIso(fromIso, interval);
    case "YEAR":
      return addMonthsIso(fromIso, interval * 12);
    case "WEEK": {
      const days = normalizeWeekdays(rule.weekdays);
      if (days.length === 0) return addDaysIso(fromIso, 7 * interval);
      const current = mondayIndex(weekdayOf(fromIso));
      const laterThisWeek = days.find((day) => mondayIndex(day) > current);
      if (laterThisWeek !== undefined) return addDaysIso(fromIso, mondayIndex(laterThisWeek) - current);
      const weekStart = addDaysIso(fromIso, -current);
      return addDaysIso(weekStart, 7 * interval + mondayIndex(days[0] ?? 1));
    }
  }
}

/**
 * Due date of the copy created when a repeating task is ticked: the first occurrence after
 * both its due date and today (ticking an overdue daily task gives tomorrow, not another overdue one).
 */
export function nextOccurrenceIso(rule: RepeatRule, dueIso: string | null, todayIso: string): string {
  const from = dueIso ?? todayIso;
  const floor = from > todayIso ? from : todayIso;
  let next = nextRepeatIso(rule, from);
  for (let guard = 0; next <= floor && guard < 5000; guard += 1) next = nextRepeatIso(rule, next);
  return next;
}

/** Moves a reminder by as many days as the due date moved (same time of day). */
export function shiftReminderIso(reminderIso: string, fromDueIso: string, toDueIso: string): string {
  return new Date(Date.parse(reminderIso) + (toMs(toDueIso) - toMs(fromDueIso))).toISOString();
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : `Tous les ${n} ${many}`);

/** "Tous les jours", "Jours ouvrés", "Toutes les 2 semaines (lun., jeu.)", "Tous les mois"… */
export function repeatLabel(rule: RepeatRule): string {
  const interval = Math.max(1, Math.floor(rule.interval));
  switch (rule.unit) {
    case "DAY":
      return plural(interval, "Tous les jours", "jours");
    case "MONTH":
      return plural(interval, "Tous les mois", "mois");
    case "YEAR":
      return plural(interval, "Tous les ans", "ans");
    case "WEEK": {
      const days = normalizeWeekdays(rule.weekdays);
      if (interval === 1 && days.length === 5 && WORKDAYS.every((day) => days.includes(day))) return "Jours ouvrés";
      const base = interval === 1 ? "Toutes les semaines" : `Toutes les ${interval} semaines`;
      return days.length > 0 ? `${base} (${days.map((day) => SHORT_WEEKDAYS[day]).join(", ")})` : base;
    }
  }
}

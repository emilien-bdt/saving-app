/**
 * Quick choices of the due date and reminder menus, and their labels.
 * Wall-clock times are in Paris (the app's time zone), whatever the server's.
 */
import { addDaysIso } from "./repeat";

const ZONE = "Europe/Paris";

/** Next Monday strictly after `todayIso` ("La semaine prochaine"). */
export function nextMondayIso(todayIso: string): string {
  const weekday = new Date(`${todayIso}T00:00:00Z`).getUTCDay();
  return addDaysIso(todayIso, weekday === 1 ? 7 : (8 - weekday) % 7 || 7);
}

/** Paris offset (minutes east of UTC) at an instant. */
function parisOffsetMinutes(instant: Date): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: ZONE, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(instant)
      .map((part) => [part.type, part.value]),
  );
  const asUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute));
  return Math.round((asUtc - Math.floor(instant.getTime() / 60_000) * 60_000) / 60_000);
}

/** "2026-12-21" + "09:00" in Paris → ISO instant. */
export function parisTimeToIso(dateIso: string, time: string): string {
  const guess = new Date(`${dateIso}T${time}:00Z`);
  const offset = parisOffsetMinutes(guess);
  const first = new Date(guess.getTime() - offset * 60_000);
  // Re-check around DST changes.
  const second = parisOffsetMinutes(first);
  return (second === offset ? first : new Date(guess.getTime() - second * 60_000)).toISOString();
}

/** ISO instant → { date: "AAAA-MM-JJ", time: "HH:MM" } in Paris (for inputs). */
export function isoToParis(iso: string): { date: string; time: string } {
  const instant = new Date(iso);
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(instant);
  const time = new Intl.DateTimeFormat("fr-FR", { timeZone: ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(instant);
  return { date, time };
}

/** Reminder quick choices, as ISO instants. "Plus tard" = in 3 hours on the hour, only before 9 pm. */
export function reminderChoices(now: Date): { id: "later" | "tomorrow" | "next-week"; label: string; iso: string }[] {
  const { date: today, time } = isoToParis(now.toISOString());
  const hour = Number(time.slice(0, 2));
  const choices: { id: "later" | "tomorrow" | "next-week"; label: string; iso: string }[] = [];
  if (hour < 21) {
    const laterHour = String(Math.min(23, hour + 3)).padStart(2, "0");
    choices.push({ id: "later", label: `Plus tard dans la journée (${laterHour}:00)`, iso: parisTimeToIso(today, `${laterHour}:00`) });
  }
  choices.push({ id: "tomorrow", label: "Demain (09:00)", iso: parisTimeToIso(addDaysIso(today, 1), "09:00") });
  choices.push({ id: "next-week", label: "La semaine prochaine (lun. 09:00)", iso: parisTimeToIso(nextMondayIso(today), "09:00") });
  return choices;
}

const dayFormat = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
const dayFormatYear = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" });

/** "lun. 21 déc." (year added when not this year). */
export function shortDayLabel(dateIso: string, todayIso: string): string {
  const date = new Date(`${dateIso}T00:00:00Z`);
  const label = (dateIso.slice(0, 4) === todayIso.slice(0, 4) ? dayFormat : dayFormatYear).format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Detail panel lines: "Échéance aujourd'hui", "Échéance : lun. 21 déc.", "En retard : …". */
export function dueDetailLabel(dueIso: string, todayIso: string): string {
  if (dueIso === todayIso) return "Échéance aujourd'hui";
  if (dueIso === addDaysIso(todayIso, 1)) return "Échéance demain";
  return `${dueIso < todayIso ? "En retard" : "Échéance"} : ${shortDayLabel(dueIso, todayIso)}`;
}

/** "Me rappeler à 09:00" / "Aujourd'hui", "Demain", "Lun. 21 déc.". */
export function reminderLabel(iso: string, todayIso: string): { time: string; day: string } {
  const { date, time } = isoToParis(iso);
  const day = date === todayIso ? "Aujourd'hui" : date === addDaysIso(todayIso, 1) ? "Demain" : shortDayLabel(date, todayIso);
  return { time: `Me rappeler à ${time}`, day };
}

/** Short label of a chosen due date: "Aujourd'hui", "Demain", "Lun. 21 déc.". */
export function dueChipLabel(dueIso: string, todayIso: string): string {
  if (dueIso === todayIso) return "Aujourd'hui";
  if (dueIso === addDaysIso(todayIso, 1)) return "Demain";
  return shortDayLabel(dueIso, todayIso);
}

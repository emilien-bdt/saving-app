"use client";

import { useState } from "react";
import { addDaysIso, REPEAT_PRESETS, type RepeatRule, type RepeatUnit, repeatLabel } from "../domain/repeat";
import { isoToParis, nextMondayIso, parisTimeToIso, reminderChoices } from "../domain/quick-dates";

/** Menu-like choices shown inline (no popover: same on a phone and a computer). */
const optionClass =
  "flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 text-left text-[16px] transition-colors active:bg-muted md:min-h-9 md:text-[15px] md:hover:bg-muted aria-pressed:font-semibold aria-pressed:text-primary";
const inputClass = "h-10 min-w-0 rounded-xl bg-muted px-3 text-[16px] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/60";

const weekdayShort = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "short" }).format(new Date(`${iso}T00:00:00Z`));

export function DueOptions({ value, today, onChange }: { value: string | null; today: string; onChange: (value: string | null) => void }) {
  const choices = [
    { label: "Aujourd'hui", value: today },
    { label: "Demain", value: addDaysIso(today, 1) },
    { label: "La semaine prochaine", value: nextMondayIso(today) },
  ];
  return (
    <div className="grid gap-0.5 py-1">
      {choices.map((choice) => (
        <button key={choice.label} type="button" aria-pressed={value === choice.value} onClick={() => onChange(choice.value)} className={optionClass}>
          {choice.label}
          <span className="text-[13px] text-muted-foreground">{weekdayShort(choice.value)}</span>
        </button>
      ))}
      <label className={`${optionClass} cursor-pointer`}>
        Choisir une date
        <input type="date" value={value ?? ""} onChange={(event) => onChange(event.target.value || null)} className={inputClass} />
      </label>
    </div>
  );
}

export function ReminderOptions({ value, onChange }: { value: string | null; onChange: (value: string | null) => void }) {
  const [now] = useState(() => new Date());
  const [notified] = useState(() => typeof Notification !== "undefined" && Notification.permission === "granted");
  const current = value ? isoToParis(value) : null;
  const [date, setDate] = useState(current?.date ?? isoToParis(addHour(now).toISOString()).date);
  const [time, setTime] = useState(current?.time ?? "09:00");
  return (
    <div className="grid gap-0.5 py-1">
      {reminderChoices(now).map((choice) => (
        <button key={choice.id} type="button" aria-pressed={value === choice.iso} onClick={() => onChange(choice.iso)} className={optionClass}>
          {choice.label}
        </button>
      ))}
      <div className="flex flex-wrap items-center gap-2 px-3 py-1.5">
        <span className="mr-auto text-[16px] md:text-[15px]">Choisir</span>
        <input type="date" aria-label="Jour du rappel" value={date} onChange={(event) => setDate(event.target.value)} className={inputClass} />
        <input type="time" aria-label="Heure du rappel" value={time} onChange={(event) => setTime(event.target.value)} className={`${inputClass} w-28`} />
        <button
          type="button"
          disabled={!date || !time}
          onClick={() => onChange(parisTimeToIso(date, time))}
          className="h-10 rounded-xl bg-primary px-3.5 text-[15px] font-semibold text-primary-foreground disabled:opacity-40"
        >
          OK
        </button>
      </div>
      {!notified ? <p className="px-3 pb-1 text-[13px] text-muted-foreground">Pour une notification à l&apos;heure, active les notifications sous tes listes.</p> : null}
    </div>
  );
}

const addHour = (date: Date) => new Date(date.getTime() + 3_600_000);

const PRESETS: { label: string; rule: RepeatRule }[] = [
  { label: "Tous les jours", rule: REPEAT_PRESETS.daily },
  { label: "Jours ouvrés", rule: REPEAT_PRESETS.workdays },
  { label: "Toutes les semaines", rule: REPEAT_PRESETS.weekly },
  { label: "Tous les mois", rule: REPEAT_PRESETS.monthly },
  { label: "Tous les ans", rule: REPEAT_PRESETS.yearly },
];
const UNITS: { value: RepeatUnit; label: string }[] = [
  { value: "DAY", label: "jour(s)" },
  { value: "WEEK", label: "semaine(s)" },
  { value: "MONTH", label: "mois" },
  { value: "YEAR", label: "an(s)" },
];
/** Monday first. */
const WEEKDAYS = [
  { day: 1, label: "L" },
  { day: 2, label: "M" },
  { day: 3, label: "M" },
  { day: 4, label: "J" },
  { day: 5, label: "V" },
  { day: 6, label: "S" },
  { day: 0, label: "D" },
];
const WEEKDAY_NAMES = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

const sameRule = (a: RepeatRule | null, b: RepeatRule) =>
  a !== null && a.unit === b.unit && a.interval === b.interval && a.weekdays.length === b.weekdays.length && a.weekdays.every((day) => b.weekdays.includes(day));

export function RepeatOptions({ value, onChange }: { value: RepeatRule | null; onChange: (value: RepeatRule | null) => void }) {
  const isPreset = PRESETS.some((preset) => sameRule(value, preset.rule));
  const [custom, setCustom] = useState(value !== null && !isPreset);
  const [rule, setRule] = useState<RepeatRule>(value ?? { unit: "WEEK", interval: 1, weekdays: [] });

  return (
    <div className="grid gap-0.5 py-1">
      {PRESETS.map((preset) => (
        <button key={preset.label} type="button" aria-pressed={sameRule(value, preset.rule)} onClick={() => onChange(preset.rule)} className={optionClass}>
          {preset.label}
        </button>
      ))}
      <button type="button" aria-pressed={custom} onClick={() => setCustom(!custom)} className={optionClass}>
        Personnalisé…
      </button>
      {custom ? (
        <div className="grid gap-3 rounded-xl bg-muted/60 p-3">
          <div className="flex items-center gap-2 text-[15px]">
            Tous les
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={999}
              aria-label="Intervalle"
              value={rule.interval}
              onChange={(event) => setRule({ ...rule, interval: Math.max(1, Math.min(999, Number(event.target.value) || 1)) })}
              className={`${inputClass} w-16 bg-card text-center`}
            />
            <select
              aria-label="Unité"
              value={rule.unit}
              onChange={(event) => setRule({ ...rule, unit: event.target.value as RepeatUnit, weekdays: event.target.value === "WEEK" ? rule.weekdays : [] })}
              className={`${inputClass} bg-card`}
            >
              {UNITS.map((unit) => (
                <option key={unit.value} value={unit.value}>
                  {unit.label}
                </option>
              ))}
            </select>
          </div>
          {rule.unit === "WEEK" ? (
            <div className="flex justify-between gap-1" role="group" aria-label="Jours de la semaine">
              {WEEKDAYS.map(({ day, label }) => {
                const on = rule.weekdays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={on}
                    aria-label={WEEKDAY_NAMES[day]}
                    onClick={() => setRule({ ...rule, weekdays: on ? rule.weekdays.filter((d) => d !== day) : [...rule.weekdays, day] })}
                    className="inline-flex size-9 items-center justify-center rounded-full bg-card text-[14px] font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] text-muted-foreground">{repeatLabel(rule)}</span>
            <button type="button" onClick={() => onChange(rule)} className="h-9 rounded-xl bg-primary px-3.5 text-[15px] font-semibold text-primary-foreground">
              Enregistrer
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

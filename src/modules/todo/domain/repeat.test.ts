import { describe, expect, it } from "vitest";
import { nextOccurrenceIso, nextRepeatIso, normalizeWeekdays, REPEAT_PRESETS, repeatLabel, shiftReminderIso } from "./repeat";

describe("nextRepeatIso", () => {
  it("adds days, weeks, months and years", () => {
    expect(nextRepeatIso({ unit: "DAY", interval: 1, weekdays: [] }, "2026-12-31")).toBe("2027-01-01");
    expect(nextRepeatIso({ unit: "DAY", interval: 3, weekdays: [] }, "2026-12-20")).toBe("2026-12-23");
    expect(nextRepeatIso(REPEAT_PRESETS.weekly, "2026-12-20")).toBe("2026-12-27");
    expect(nextRepeatIso(REPEAT_PRESETS.monthly, "2026-12-05")).toBe("2027-01-05");
    expect(nextRepeatIso(REPEAT_PRESETS.yearly, "2026-12-05")).toBe("2027-12-05");
  });

  it("clamps to the end of shorter months", () => {
    expect(nextRepeatIso(REPEAT_PRESETS.monthly, "2027-01-31")).toBe("2027-02-28");
    expect(nextRepeatIso(REPEAT_PRESETS.yearly, "2028-02-29")).toBe("2029-02-28");
  });

  it("walks through chosen weekdays, then skips `interval` weeks", () => {
    // 2026-12-21 = Monday.
    expect(nextRepeatIso(REPEAT_PRESETS.workdays, "2026-12-21")).toBe("2026-12-22");
    expect(nextRepeatIso(REPEAT_PRESETS.workdays, "2026-12-25")).toBe("2026-12-28"); // Friday → Monday
    expect(nextRepeatIso(REPEAT_PRESETS.workdays, "2026-12-26")).toBe("2026-12-28"); // Saturday → Monday
    const tuesdays = { unit: "WEEK", interval: 2, weekdays: [2] } as const;
    expect(nextRepeatIso(tuesdays, "2026-12-22")).toBe("2027-01-05");
    const mondayThursday = { unit: "WEEK", interval: 2, weekdays: [4, 1] } as const;
    expect(nextRepeatIso(mondayThursday, "2026-12-21")).toBe("2026-12-24");
    expect(nextRepeatIso(mondayThursday, "2026-12-24")).toBe("2027-01-04");
    // Sunday ends the week.
    expect(nextRepeatIso({ unit: "WEEK", interval: 1, weekdays: [0] }, "2026-12-21")).toBe("2026-12-27");
  });
});

describe("nextOccurrenceIso", () => {
  it("follows the due date when ticked on time or early", () => {
    expect(nextOccurrenceIso(REPEAT_PRESETS.weekly, "2026-12-25", "2026-12-23")).toBe("2027-01-01");
    expect(nextOccurrenceIso(REPEAT_PRESETS.daily, "2026-12-20", "2026-12-20")).toBe("2026-12-21");
  });

  it("never creates an already overdue copy", () => {
    expect(nextOccurrenceIso(REPEAT_PRESETS.daily, "2026-12-10", "2026-12-20")).toBe("2026-12-21");
    expect(nextOccurrenceIso(REPEAT_PRESETS.monthly, "2026-12-01", "2026-12-05")).toBe("2027-01-01");
  });

  it("starts from today without a due date", () => {
    expect(nextOccurrenceIso(REPEAT_PRESETS.weekly, null, "2026-12-20")).toBe("2026-12-27");
  });
});

describe("shiftReminderIso", () => {
  it("keeps the time of day", () => {
    expect(shiftReminderIso("2026-12-20T08:30:00.000Z", "2026-12-20", "2026-12-27")).toBe("2026-12-27T08:30:00.000Z");
  });
});

describe("repeatLabel / normalizeWeekdays", () => {
  it("speaks French", () => {
    expect(repeatLabel(REPEAT_PRESETS.daily)).toBe("Tous les jours");
    expect(repeatLabel(REPEAT_PRESETS.workdays)).toBe("Jours ouvrés");
    expect(repeatLabel({ unit: "DAY", interval: 2, weekdays: [] })).toBe("Tous les 2 jours");
    expect(repeatLabel({ unit: "WEEK", interval: 2, weekdays: [4, 1] })).toBe("Toutes les 2 semaines (lun., jeu.)");
    expect(repeatLabel(REPEAT_PRESETS.yearly)).toBe("Tous les ans");
  });

  it("orders weekdays from Monday and drops junk", () => {
    expect(normalizeWeekdays([0, 3, 1, 3, 9])).toEqual([1, 3, 0]);
  });
});

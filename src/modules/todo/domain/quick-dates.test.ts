import { describe, expect, it } from "vitest";
import { dueDetailLabel, isoToParis, nextMondayIso, parisTimeToIso, reminderChoices, reminderLabel } from "./quick-dates";

describe("quick dates", () => {
  it("finds next Monday", () => {
    expect(nextMondayIso("2026-12-20")).toBe("2026-12-21"); // Sunday
    expect(nextMondayIso("2026-12-21")).toBe("2026-12-28"); // Monday → next week's
    expect(nextMondayIso("2026-12-26")).toBe("2026-12-28");
  });

  it("converts Paris wall time, winter and summer", () => {
    expect(parisTimeToIso("2026-12-21", "09:00")).toBe("2026-12-21T08:00:00.000Z");
    expect(parisTimeToIso("2026-07-01", "09:00")).toBe("2026-07-01T07:00:00.000Z");
    expect(isoToParis("2026-12-21T23:30:00.000Z")).toEqual({ date: "2026-12-22", time: "00:30" });
  });

  it("offers reminder choices", () => {
    // 10:15 in Paris.
    const morning = reminderChoices(new Date("2026-12-21T09:15:00.000Z"));
    expect(morning.map((c) => c.id)).toEqual(["later", "tomorrow", "next-week"]);
    expect(morning[0]?.iso).toBe("2026-12-21T12:00:00.000Z");
    expect(morning[1]?.iso).toBe("2026-12-22T08:00:00.000Z");
    expect(morning[2]?.iso).toBe("2026-12-28T08:00:00.000Z");
    // 22:00 in Paris: no "later today".
    expect(reminderChoices(new Date("2026-12-21T21:00:00.000Z")).map((c) => c.id)).toEqual(["tomorrow", "next-week"]);
  });

  it("labels due dates and reminders", () => {
    expect(dueDetailLabel("2026-12-21", "2026-12-21")).toBe("Échéance aujourd'hui");
    expect(dueDetailLabel("2026-12-22", "2026-12-21")).toBe("Échéance demain");
    expect(dueDetailLabel("2026-12-18", "2026-12-21")).toBe("En retard : Ven. 18 déc.");
    expect(dueDetailLabel("2027-01-04", "2026-12-21")).toBe("Échéance : Lun. 4 janv. 2027");
    expect(reminderLabel("2026-12-22T08:00:00.000Z", "2026-12-21")).toEqual({ time: "Me rappeler à 09:00", day: "Demain" });
  });
});

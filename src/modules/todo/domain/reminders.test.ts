import { describe, expect, it } from "vitest";
import { reminderMessage, reminderRecipients } from "./reminders";

const base = { taskId: "t1", title: "Appeler le garagiste", creatorId: "a", assigneeId: null, listName: "Maison", dueIso: "2026-12-21" };

describe("reminders", () => {
  it("notifies the creator and the assignee once each", () => {
    expect(reminderRecipients(base)).toEqual(["a"]);
    expect(reminderRecipients({ ...base, assigneeId: "b" })).toEqual(["a", "b"]);
    expect(reminderRecipients({ ...base, assigneeId: "a" })).toEqual(["a"]);
  });

  it("writes the notification", () => {
    expect(reminderMessage(base, "2026-12-21")).toEqual({
      title: "Appeler le garagiste",
      body: "Rappel · Maison · pour aujourd'hui",
      url: "/todo/toutes?tache=t1",
      tag: "todo-t1",
    });
    expect(reminderMessage({ ...base, listName: null, dueIso: "2026-12-24" }, "2026-12-21").body).toBe("Rappel · échéance le 24/12");
    expect(reminderMessage({ ...base, dueIso: null }, "2026-12-21").body).toBe("Rappel · Maison");
  });
});

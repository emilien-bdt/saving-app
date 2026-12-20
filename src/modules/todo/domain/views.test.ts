import { describe, expect, it } from "vitest";
import { groupPlanned, inSmartList, newTaskDefaults, plannedDayIso, reorder, sortTasks, suggestMyDay, type ViewTask } from "./views";

const TODAY = "2026-12-21"; // Monday
const ctx = { todayIso: TODAY, userId: "me" };
const task = (id: string, extra: Partial<ViewTask> = {}): ViewTask => ({
  id,
  title: id,
  dueIso: null,
  priority: "NORMAL",
  createdAtIso: "2026-12-01T10:00:00.000Z",
  completedAtIso: null,
  myDayIso: null,
  reminderAtIso: null,
  listId: "l1",
  assigneeId: null,
  sortOrder: 0,
  ...extra,
});
const ids = (tasks: readonly ViewTask[]) => tasks.map((t) => t.id);

describe("inSmartList", () => {
  it("Ma journée only counts today", () => {
    expect(inSmartList(task("a", { myDayIso: TODAY }), "my-day", ctx)).toBe(true);
    expect(inSmartList(task("a", { myDayIso: "2026-12-20" }), "my-day", ctx)).toBe(false);
  });

  it("matches the other smart lists", () => {
    expect(inSmartList(task("a", { priority: "HIGH" }), "important", ctx)).toBe(true);
    expect(inSmartList(task("a", { reminderAtIso: "2026-12-22T08:00:00.000Z" }), "planned", ctx)).toBe(true);
    expect(inSmartList(task("a"), "planned", ctx)).toBe(false);
    expect(inSmartList(task("a", { assigneeId: "me" }), "assigned", ctx)).toBe(true);
    expect(inSmartList(task("a", { listId: null }), "inbox", ctx)).toBe(true);
    expect(inSmartList(task("a"), "inbox", ctx)).toBe(false);
    expect(inSmartList(task("a", { completedAtIso: "2026-12-20T10:00:00.000Z" }), "completed", ctx)).toBe(true);
  });

  it("gives defaults to tasks added from a smart list", () => {
    expect(newTaskDefaults("my-day", ctx)).toEqual({ myDayIso: TODAY, priority: "NORMAL", dueIso: null, assigneeId: null });
    expect(newTaskDefaults("important", ctx).priority).toBe("HIGH");
    expect(newTaskDefaults("planned", ctx).dueIso).toBe(TODAY);
    expect(newTaskDefaults("assigned", ctx).assigneeId).toBe("me");
  });
});

describe("groupPlanned", () => {
  it("groups by due date, or reminder day in Paris time", () => {
    // 23:30 UTC on the 21st = the 22nd in Paris.
    expect(plannedDayIso(task("r", { reminderAtIso: "2026-12-21T23:30:00.000Z" }))).toBe("2026-12-22");
    const groups = groupPlanned(
      [
        task("later", { dueIso: "2027-02-01" }),
        task("late", { dueIso: "2026-12-01" }),
        task("tomorrow", { reminderAtIso: "2026-12-22T08:00:00.000Z" }),
        task("today2", { dueIso: TODAY, sortOrder: 1 }),
        task("today1", { dueIso: TODAY, sortOrder: 0 }),
        task("none"),
      ],
      TODAY,
    );
    expect(groups.map((g) => [g.id, ids(g.tasks)])).toEqual([
      ["overdue", ["late"]],
      ["today", ["today1", "today2"]],
      ["tomorrow", ["tomorrow"]],
      ["later", ["later"]],
    ]);
  });
});

describe("suggestMyDay", () => {
  it("suggests leftovers, due, upcoming and recent tasks, each once", () => {
    const groups = suggestMyDay(
      [
        task("in-today", { myDayIso: TODAY, dueIso: TODAY }),
        task("leftover", { myDayIso: "2026-12-20", dueIso: TODAY }),
        task("overdue", { dueIso: "2026-12-18" }),
        task("due-today", { dueIso: TODAY }),
        task("soon", { dueIso: "2026-12-23" }),
        task("far", { dueIso: "2027-01-10" }),
        task("new", { createdAtIso: "2026-12-20T09:00:00.000Z" }),
        task("old"),
        task("done", { dueIso: TODAY, completedAtIso: "2026-12-21T07:00:00.000Z" }),
      ],
      TODAY,
    );
    expect(groups.map((g) => [g.id, ids(g.tasks)])).toEqual([
      ["yesterday", ["leftover"]],
      ["due", ["overdue", "due-today"]],
      ["upcoming", ["soon"]],
      ["recent", ["new"]],
    ]);
  });
});

describe("sortTasks", () => {
  const tasks = [
    task("b", { title: "Banane", dueIso: "2026-12-25", sortOrder: 2, createdAtIso: "2026-12-03T00:00:00.000Z" }),
    task("a", { title: "abricot", priority: "HIGH", sortOrder: 1, createdAtIso: "2026-12-01T00:00:00.000Z" }),
    task("c", { title: "Cerise", dueIso: "2026-12-22", sortOrder: 0, createdAtIso: "2026-12-02T00:00:00.000Z" }),
  ];

  it("sorts by each criterion", () => {
    expect(ids(sortTasks(tasks, "MANUAL"))).toEqual(["c", "a", "b"]);
    expect(ids(sortTasks(tasks, "IMPORTANCE"))).toEqual(["a", "c", "b"]);
    expect(ids(sortTasks(tasks, "DUE_DATE"))).toEqual(["c", "b", "a"]);
    expect(ids(sortTasks(tasks, "ALPHABETICAL"))).toEqual(["a", "b", "c"]);
    expect(ids(sortTasks(tasks, "CREATED"))).toEqual(["b", "c", "a"]);
  });

  it("reverses the criterion but keeps undated tasks last", () => {
    expect(ids(sortTasks(tasks, "DUE_DATE", true))).toEqual(["b", "c", "a"]);
    expect(ids(sortTasks(tasks, "ALPHABETICAL", true))).toEqual(["c", "b", "a"]);
  });
});

describe("reorder", () => {
  it("renumbers only what moved", () => {
    expect(reorder(["a", "b", "c", "d"], "d", 1)).toEqual([
      { id: "d", sortOrder: 1 },
      { id: "b", sortOrder: 2 },
      { id: "c", sortOrder: 3 },
    ]);
    expect(reorder(["a", "b", "c"], "a", 2)).toEqual([
      { id: "b", sortOrder: 0 },
      { id: "c", sortOrder: 1 },
      { id: "a", sortOrder: 2 },
    ]);
    expect(reorder(["a", "b"], "x", 0)).toEqual([]);
  });
});

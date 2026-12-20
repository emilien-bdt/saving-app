import { describe, expect, it } from "vitest";
import { latestVersion, releases, releasesFor } from "./whats-new";

describe("whats-new", () => {
  it("latest version is the first release", () => {
    expect(latestVersion).toBe(releases[0]?.version);
  });

  it("hides the notes of disabled modules", () => {
    const visible = releasesFor(["todo"]).flatMap((release) => release.notes);
    expect(visible.length).toBeGreaterThan(0);
    expect(visible.some((note) => note.moduleId === "todo")).toBe(false);
  });

  it("drops a release left without notes", () => {
    expect(releasesFor(["todo", "repas", "finances"]).find((release) => release.version === "1.1")).toBeUndefined();
  });
});

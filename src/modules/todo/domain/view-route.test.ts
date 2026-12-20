import { describe, expect, it } from "vitest";
import { smartListFromSlug, viewHref } from "./view-route";

describe("view routes", () => {
  it("round-trips smart list slugs", () => {
    expect(viewHref({ kind: "smart", id: "my-day" })).toBe("/todo/ma-journee");
    expect(smartListFromSlug("ma-journee")).toBe("my-day");
    expect(smartListFromSlug("planifie")).toBe("planned");
    expect(smartListFromSlug("nope")).toBeNull();
    expect(viewHref({ kind: "list", id: "abc" })).toBe("/todo/liste/abc");
  });
});

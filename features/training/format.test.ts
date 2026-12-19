import { describe, expect, it } from "vitest";
import { formatWeekStart } from "./format";

describe("formatWeekStart", () => {
  it("formats date-only week starts in UTC without day drift", () => {
    expect(formatWeekStart("2026-06-01", "en")).toBe("Jun 1, 2026");
  });

  it("formats full ISO timestamps", () => {
    expect(formatWeekStart("2026-06-01T12:00:00.000Z", "en")).toBe("Jun 1, 2026");
  });
});

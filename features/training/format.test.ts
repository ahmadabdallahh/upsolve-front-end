import { describe, expect, it } from "vitest";
import { formatWeekStart, isPlanWeekEnded, weekStartUtc } from "./format";

describe("formatWeekStart", () => {
  it("formats date-only week starts in UTC without day drift", () => {
    expect(formatWeekStart("2026-06-01", "en")).toBe("Jun 1, 2026");
  });

  it("formats full ISO timestamps", () => {
    expect(formatWeekStart("2026-06-01T12:00:00.000Z", "en")).toBe("Jun 1, 2026");
  });

  it("computes the Monday UTC week start and detects ended plan weeks", () => {
    const now = new Date("2026-06-07T23:00:00.000Z");
    expect(weekStartUtc(now)).toBe("2026-06-01");
    expect(weekStartUtc(new Date("2026-06-08T00:00:00.000Z"))).toBe("2026-06-08");
    expect(isPlanWeekEnded("2026-05-25", now)).toBe(true);
    expect(isPlanWeekEnded("2026-06-01T12:00:00.000Z", now)).toBe(false);
  });
});

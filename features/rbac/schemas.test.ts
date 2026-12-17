import { describe, expect, it } from "vitest";
import { adminUserSearchSchema, parseOptionalUuid } from "./schemas";

describe("rbac schemas", () => {
  it("validates optional UUID filters", () => {
    expect(parseOptionalUuid("")).toEqual({ ok: true, value: "" });
    expect(parseOptionalUuid(" 2f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c ")).toEqual({
      ok: true,
      value: "2f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c",
    });
    expect(parseOptionalUuid("not-a-uuid")).toEqual({ ok: false, error: "Enter a valid UUID." });
  });

  it("caps admin user search queries at 100 characters", () => {
    expect(adminUserSearchSchema.safeParse("a".repeat(100)).success).toBe(true);
    expect(adminUserSearchSchema.safeParse("a".repeat(101)).success).toBe(false);
  });
});

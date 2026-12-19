import { describe, expect, it } from "vitest";
import { EMPTY_SCOPE_FORM, validateScopeForm } from "./selection";

describe("validateScopeForm", () => {
  it("returns no selection for full history", () => {
    expect(validateScopeForm(EMPTY_SCOPE_FORM)).toEqual({
      selection: null,
      errors: {},
      valid: true,
    });
  });

  it("validates a date range and requires ordered real dates", () => {
    expect(
      validateScopeForm({
        ...EMPTY_SCOPE_FORM,
        mode: "dateRange",
        from: "2026-01-01",
        to: "2026-01-31",
      }),
    ).toEqual({
      selection: { dateRange: { from: "2026-01-01", to: "2026-01-31" } },
      errors: {},
      valid: true,
    });

    expect(
      validateScopeForm({
        ...EMPTY_SCOPE_FORM,
        mode: "dateRange",
        from: "2026-02-01",
        to: "2026-01-01",
      }),
    ).toMatchObject({ selection: null, valid: false, errors: { to: "rangeOrder" } });
    expect(
      validateScopeForm({
        ...EMPTY_SCOPE_FORM,
        mode: "dateRange",
        from: "2026-02-30",
        to: "2026-03-01",
      }),
    ).toMatchObject({ selection: null, valid: false, errors: { from: "invalidDate" } });
    expect(
      validateScopeForm({ ...EMPTY_SCOPE_FORM, mode: "dateRange", from: "", to: "2026-01-01" }),
    ).toMatchObject({ selection: null, valid: false, errors: { from: "dateRequired" } });
  });

  it("parses, dedupes, sorts, and validates contest IDs", () => {
    expect(
      validateScopeForm({ ...EMPTY_SCOPE_FORM, mode: "contestIds", contestIds: "1901, 1900 1901" }),
    ).toEqual({
      selection: { contestIds: [1900, 1901] },
      errors: {},
      valid: true,
    });
    expect(
      validateScopeForm({ ...EMPTY_SCOPE_FORM, mode: "contestIds", contestIds: "" }),
    ).toMatchObject({ selection: null, valid: false, errors: { contestIds: "contestsRequired" } });
    expect(
      validateScopeForm({ ...EMPTY_SCOPE_FORM, mode: "contestIds", contestIds: "1900,abc" }),
    ).toMatchObject({ selection: null, valid: false, errors: { contestIds: "contestInvalid" } });
    expect(
      validateScopeForm({ ...EMPTY_SCOPE_FORM, mode: "contestIds", contestIds: "0" }),
    ).toMatchObject({ selection: null, valid: false, errors: { contestIds: "contestInvalid" } });
  });
});

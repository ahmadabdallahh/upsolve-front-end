import { describe, expect, it } from "vitest";
import { analysisStatusRefetchInterval } from "./hooks";

describe("analysis status polling", () => {
  it("polls only pending/processing states and stops on errors and terminal states", () => {
    expect(analysisStatusRefetchInterval({ state: { status: "pending" } })).toBe(false);
    expect(
      analysisStatusRefetchInterval({
        state: { status: "success", data: { analysis: { status: "processing" } } },
      }),
    ).toBe(3_000);
    expect(
      analysisStatusRefetchInterval({
        state: { status: "success", data: { analysis: { status: "completed" } } },
      }),
    ).toBe(false);
    expect(
      analysisStatusRefetchInterval({
        state: { status: "error", data: { analysis: { status: "processing" } } },
      }),
    ).toBe(false);
  });
});

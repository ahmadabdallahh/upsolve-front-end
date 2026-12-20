import { afterEach, describe, expect, it, vi } from "vitest";
import { track } from "./analytics";

type PlausibleWindow = Window & {
  plausible?: (event: string, options?: { props?: Record<string, unknown> }) => void;
  dataLayer?: unknown[];
};

describe("analytics track", () => {
  afterEach(() => {
    window.localStorage.clear();
    delete (window as PlausibleWindow).plausible;
    delete (window as PlausibleWindow).dataLayer;
  });

  it("sends custom events to Plausible alongside local storage and dataLayer", () => {
    const plausible = vi.fn();
    (window as PlausibleWindow).plausible = plausible;
    (window as PlausibleWindow).dataLayer = [];

    track("analysis_completed", { source: "test", count: 2 });

    expect(plausible).toHaveBeenCalledWith("analysis_completed", {
      props: { source: "test", count: 2 },
    });
    expect((window as PlausibleWindow).dataLayer).toContainEqual({
      event: "analysis_completed",
      source: "test",
      count: 2,
    });
    const stored = JSON.parse(window.localStorage.getItem("upsolve:analytics") ?? "[]") as Array<{
      event: string;
    }>;
    expect(stored[0]?.event).toBe("analysis_completed");
  });

  it("never throws when Plausible fails or is absent", () => {
    (window as PlausibleWindow).plausible = () => {
      throw new Error("blocked");
    };
    expect(() => track("plan_created", { source: "regenerate" })).not.toThrow();
    expect(window.localStorage.getItem("upsolve:analytics")).toContain("plan_created");

    delete (window as PlausibleWindow).plausible;
    expect(() => track("plan_completed", { planId: "p1" })).not.toThrow();
  });
});

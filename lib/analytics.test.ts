import { afterEach, describe, expect, it, vi } from "vitest";
import { track, trackPageview } from "./analytics";

type PlausibleWindow = Window & {
  plausible?: ((event: string, options?: { props?: Record<string, unknown> }) => void) & {
    q?: unknown[][];
  };
  dataLayer?: unknown[];
};

describe("analytics track", () => {
  afterEach(() => {
    window.localStorage.clear();
    delete (window as PlausibleWindow).plausible;
    delete (window as PlausibleWindow).dataLayer;
    window.history.replaceState(null, "", "/");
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

  it("queues early events before Plausible loads and drains them when it arrives", () => {
    track("plan_created", { source: "early" });

    const stub = (window as PlausibleWindow).plausible;
    expect(stub?.q).toEqual([["plan_created", { props: { source: "early" } }]]);

    const received: unknown[][] = [];
    const loaded = vi.fn((...args: unknown[]) => {
      received.push(args);
    });
    for (const args of stub?.q ?? []) loaded(...args);
    (window as PlausibleWindow).plausible = loaded;

    expect(received).toEqual([["plan_created", { props: { source: "early" } }]]);
  });

  it("queues early pageviews and ignores events on token routes", () => {
    trackPageview();
    expect((window as PlausibleWindow).plausible?.q).toEqual([["pageview"]]);

    delete (window as PlausibleWindow).plausible;
    window.localStorage.clear();
    window.history.replaceState(null, "", "/shared/secret-token");
    track("plan_created", { source: "shared" });
    expect((window as PlausibleWindow).plausible).toBeUndefined();
    expect(window.localStorage.getItem("upsolve:analytics")).toBeNull();

    const plausible = vi.fn();
    (window as PlausibleWindow).plausible = plausible;
    trackPageview();
    expect(plausible).not.toHaveBeenCalled();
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

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AnalyticsScript, isTokenRoute } from "./analytics-script";

const navigation = vi.hoisted(() => ({ pathname: "/" as string | null }));

vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));
vi.mock("next/script", () => ({
  default: (props: Record<string, unknown>) => (
    <script
      data-testid="plausible-script"
      data-domain={String(props["data-domain"])}
      data-src={String(props.src)}
    />
  ),
}));

describe("AnalyticsScript", () => {
  afterEach(() => {
    cleanup();
    navigation.pathname = "/";
    window.history.replaceState(null, "", "/");
    delete (window as Window & { plausible?: unknown }).plausible;
  });

  it("loads manual-pageview Plausible on normal pages", () => {
    navigation.pathname = "/dashboard";
    render(<AnalyticsScript domain="upsolve.xyz" />);
    const script = screen.getByTestId("plausible-script");
    expect(script).toHaveAttribute("data-domain", "upsolve.xyz");
    expect(script).toHaveAttribute("data-src", "https://plausible.io/js/script.manual.js");
  });

  it("skips Plausible on token-bearing routes including shared links", () => {
    for (const path of [
      "/reset-password",
      "/auth/callback",
      "/unsubscribe",
      "/verify-email",
      "/shared",
      "/shared/secret-token",
      "/shared/secret-token/",
      "/unsubscribe/",
    ]) {
      navigation.pathname = path;
      expect(isTokenRoute(path)).toBe(true);
      render(<AnalyticsScript domain="upsolve.xyz" />);
      expect(screen.queryByTestId("plausible-script")).toBeNull();
      cleanup();
    }
  });

  it("tracks SPA pageviews only on non-token routes", () => {
    const plausible = vi.fn();
    (window as Window & { plausible?: typeof plausible }).plausible = plausible;
    navigation.pathname = "/dashboard";
    const { rerender } = render(<AnalyticsScript domain="upsolve.xyz" />);
    expect(plausible).toHaveBeenCalledWith("pageview");
    expect(plausible).toHaveBeenCalledTimes(1);

    navigation.pathname = "/shared/secret-token";
    rerender(<AnalyticsScript domain="upsolve.xyz" />);
    expect(screen.queryByTestId("plausible-script")).toBeNull();
    expect(plausible).toHaveBeenCalledTimes(1);

    navigation.pathname = "/contests";
    rerender(<AnalyticsScript domain="upsolve.xyz" />);
    expect(screen.getByTestId("plausible-script")).toBeInTheDocument();
    expect(plausible).toHaveBeenCalledTimes(2);
    expect(plausible).toHaveBeenLastCalledWith("pageview");
  });
});

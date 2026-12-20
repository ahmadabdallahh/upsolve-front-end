import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AnalyticsScript, isTokenRoute } from "./analytics-script";

const navigation = vi.hoisted(() => ({ pathname: "/" as string | null }));

vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));
vi.mock("next/script", () => ({
  default: (props: Record<string, unknown>) => (
    <script data-testid="plausible-script" data-domain={String(props["data-domain"])} />
  ),
}));

describe("AnalyticsScript", () => {
  afterEach(() => {
    cleanup();
    navigation.pathname = "/";
  });

  it("loads Plausible on normal pages", () => {
    navigation.pathname = "/dashboard";
    render(<AnalyticsScript domain="upsolve.xyz" />);
    expect(screen.getByTestId("plausible-script")).toHaveAttribute("data-domain", "upsolve.xyz");
  });

  it("skips Plausible on token-bearing routes", () => {
    for (const path of [
      "/reset-password",
      "/auth/callback",
      "/unsubscribe",
      "/verify-email",
      "/unsubscribe/",
    ]) {
      navigation.pathname = path;
      expect(isTokenRoute(path)).toBe(true);
      render(<AnalyticsScript domain="upsolve.xyz" />);
      expect(screen.queryByTestId("plausible-script")).toBeNull();
      cleanup();
    }
  });
});

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it } from "vitest";
import ar from "@/messages/ar.json";
import { SnapshotCard } from "./snapshot-card";

describe("SnapshotCard RTL numeric isolation", () => {
  afterEach(cleanup);

  it("keeps numeric tokens LTR-isolated in Arabic", () => {
    render(
      <NextIntlClientProvider locale="ar" messages={ar} timeZone="UTC">
        <SnapshotCard />
      </NextIntlClientProvider>,
    );

    for (const token of ["1,842", "+124", "68%", "34 / 50", "82%", "64%"]) {
      const element = screen.getByText(token);
      expect(element).toHaveAttribute("dir", "ltr");
    }
  });

  it("styles numeric tokens and hero card with RTL-safe overflow rules", () => {
    const css = readFileSync(join(process.cwd(), "features/landing/landing.css"), "utf8");
    expect(css).toMatch(/\.krate strong[\s\S]*unicode-bidi:\s*isolate/);
    expect(css).toMatch(/\.kcard\s*\{[^}]*min-width:\s*0/);
    expect(css).toMatch(/\.hero-side\s*\{[^}]*padding-inline-start:/);
    expect(css).toMatch(/\.kgrid\s*\{[^}]*minmax\(0,/);
    expect(css).toMatch(/\.kgrid > div\s*\{[^}]*min-width:\s*0/);
  });
});

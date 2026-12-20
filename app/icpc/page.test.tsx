import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import IcpcPage, { generateMetadata } from "./page";

vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => `${key}-copy`,
}));

vi.mock("@/components/static-page-shell", () => ({
  StaticPageShell: ({
    eyebrow,
    title,
    children,
  }: {
    eyebrow: string;
    title: string;
    children: React.ReactNode;
  }) => (
    <div data-testid="static-page-shell">
      <span data-testid="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      {children}
    </div>
  ),
}));

vi.mock("@/features/icpc/components/icpc-contests-list", () => ({
  IcpcContestsList: () => <div data-testid="icpc-contests-list" />,
}));

describe("/icpc page", () => {
  afterEach(cleanup);

  it("exports indexable metadata from the ICPC page copy", async () => {
    await expect(generateMetadata()).resolves.toEqual({
      title: "title-copy",
      description: "lead-copy",
    });
  });

  it("renders the ICPC shell, list, and public links", async () => {
    const element = await IcpcPage();
    render(element);

    expect(screen.getByTestId("static-page-shell")).toBeInTheDocument();
    expect(screen.getByTestId("icpc-contests-list")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "signupCta-copy" })).toHaveAttribute("href", "/signup");
    expect(screen.getByRole("link", { name: "back-copy" })).toHaveAttribute("href", "/");
  });
});

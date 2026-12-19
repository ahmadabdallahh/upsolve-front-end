import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SettingsPage from "./page";

vi.mock("@/features/auth/components/app-header", () => ({ AppHeader: () => null }));
vi.mock("@/features/auth/components/require-auth", () => ({
  RequireAuth: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("./settings-screen", () => ({
  SettingsScreen: ({ initialTab }: { initialTab?: string }) => (
    <div data-testid="initial-tab">{initialTab}</div>
  ),
}));

async function renderPage(tab?: string | string[]) {
  const element = await SettingsPage({ searchParams: Promise.resolve({ tab }) });
  return render(element);
}

describe("SettingsPage searchParams", () => {
  afterEach(() => cleanup());

  it("passes ai when tab=ai", async () => {
    await renderPage("ai");
    expect(screen.getByTestId("initial-tab")).toHaveTextContent("ai");
  });

  it("defaults to account for other or missing tabs", async () => {
    await renderPage();
    expect(screen.getByTestId("initial-tab")).toHaveTextContent("account");
  });
});

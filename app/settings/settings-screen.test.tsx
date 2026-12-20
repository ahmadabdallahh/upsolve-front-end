import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { SettingsScreen, type SettingsTab } from "./settings-screen";
import en from "@/messages/en.json";

const nav = vi.hoisted(() => ({
  search: "",
  replace: vi.fn((url: string) => {
    const queryIndex = url.indexOf("?");
    nav.search = queryIndex === -1 ? "" : url.slice(queryIndex);
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: nav.replace }),
  usePathname: () => "/settings",
  useSearchParams: () => new URLSearchParams(nav.search),
}));
vi.mock("@/features/account-settings/components/account-settings-view", () => ({
  AccountSettingsView: () => <div data-testid="account-view">Account view</div>,
}));
vi.mock("@/features/ai/components/settings-view", () => ({
  SettingsView: () => <div data-testid="ai-view">AI view</div>,
}));

function renderScreen(initialTab?: SettingsTab) {
  return render(
    <I18nProvider initialLocale="en" initialMessages={en}>
      <SettingsScreen initialTab={initialTab} />
    </I18nProvider>,
  );
}

describe("SettingsScreen", () => {
  beforeEach(() => {
    nav.search = "";
    nav.replace.mockClear();
  });
  afterEach(() => cleanup());

  it("defaults to the account tab", () => {
    renderScreen();
    expect(screen.getByTestId("account-view")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Account & security" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("normalizes an unknown tab query param", () => {
    nav.search = "?tab=bogus";
    renderScreen();
    expect(nav.replace).toHaveBeenCalledWith("/settings", { scroll: false });
  });

  it("opens the AI tab when deep-linked", () => {
    nav.search = "?tab=ai";
    renderScreen("account");
    expect(screen.getByTestId("ai-view")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "AI providers" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("switches tabs manually and syncs the URL", async () => {
    const user = userEvent.setup();
    const { rerender } = renderScreen("account");
    await user.click(screen.getByRole("button", { name: "AI providers" }));
    expect(nav.replace).toHaveBeenCalledWith("/settings?tab=ai", { scroll: false });
    rerender(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <SettingsScreen initialTab="account" />
      </I18nProvider>,
    );
    expect(screen.getByTestId("ai-view")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Account & security" }));
    expect(nav.replace).toHaveBeenCalledWith("/settings", { scroll: false });
    rerender(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <SettingsScreen initialTab="account" />
      </I18nProvider>,
    );
    expect(screen.getByTestId("account-view")).toBeInTheDocument();
  });

  it("follows URL changes from back/forward navigation", () => {
    nav.search = "?tab=ai";
    const { rerender } = renderScreen();
    expect(screen.getByTestId("ai-view")).toBeInTheDocument();

    nav.search = "";
    rerender(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <SettingsScreen initialTab="account" />
      </I18nProvider>,
    );
    expect(screen.getByTestId("account-view")).toBeInTheDocument();
  });
});

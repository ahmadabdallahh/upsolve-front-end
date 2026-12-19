import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { SettingsScreen, type SettingsTab } from "./settings-screen";

vi.mock("@/features/account-settings/components/account-settings-view", () => ({
  AccountSettingsView: () => <div data-testid="account-view">Account view</div>,
}));
vi.mock("@/features/ai/components/settings-view", () => ({
  SettingsView: () => <div data-testid="ai-view">AI view</div>,
}));

function renderScreen(initialTab?: SettingsTab) {
  return render(
    <I18nProvider initialLocale="en">
      <SettingsScreen initialTab={initialTab} />
    </I18nProvider>,
  );
}

describe("SettingsScreen", () => {
  afterEach(() => cleanup());

  it("defaults to the account tab", () => {
    renderScreen();
    expect(screen.getByTestId("account-view")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Account & security" })).toHaveAttribute("aria-current", "true");
  });

  it("opens the AI tab when deep-linked", () => {
    renderScreen("ai");
    expect(screen.getByTestId("ai-view")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "AI providers" })).toHaveAttribute("aria-current", "true");
  });

  it("still switches tabs manually", async () => {
    const user = userEvent.setup();
    renderScreen("ai");
    await user.click(screen.getByRole("button", { name: "Account & security" }));
    expect(screen.getByTestId("account-view")).toBeInTheDocument();
  });
});

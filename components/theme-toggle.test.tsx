import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import en from "@/messages/en.json";
import { ThemeToggle } from "./theme-toggle";

describe("ThemeToggle", () => {
  beforeEach(() => {
    document.documentElement.dataset.theme = "dark";
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    document.documentElement.dataset.theme = "dark";
  });

  it("keeps label, pressed state, and document theme in sync", async () => {
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <ThemeToggle />
      </I18nProvider>,
    );
    const button = screen.getByRole("button", { name: "Dark theme" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button).toHaveAttribute("title", "Switch to light theme");

    fireEvent.click(button);
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(screen.getByRole("button", { name: "Light theme" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Light theme" })).toHaveAttribute(
      "title",
      "Switch to dark theme",
    );

    document.documentElement.dataset.theme = "dark";
    await waitFor(() => {
      const updated = screen.getByRole("button", { name: "Dark theme" });
      expect(updated).toHaveAttribute("aria-pressed", "false");
    });
  });
});

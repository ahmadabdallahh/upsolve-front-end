import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { AuthDialog } from "./auth-dialog";
import en from "@/messages/en.json";

vi.mock("./login-form", () => ({ LoginForm: () => <input aria-label="Identifier" /> }));
vi.mock("./signup-form", () => ({ SignupForm: () => <input aria-label="Username" /> }));

function Harness({ onClose }: { onClose: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open auth
      </button>
      {open ? (
        <AuthDialog
          initialMode="login"
          onClose={() => {
            onClose();
            setOpen(false);
          }}
        />
      ) : null}
    </>
  );
}

describe("AuthDialog", () => {
  afterEach(cleanup);

  it("opens with an accessible name", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <Harness onClose={vi.fn()} />
      </I18nProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Open auth" }));

    expect(screen.getByRole("dialog", { name: "Welcome back" })).toBeInTheDocument();
  });

  it("leaves the modal interactable and inerts sibling content instead of the modal", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <Harness onClose={vi.fn()} />
      </I18nProvider>,
    );
    const trigger = screen.getByRole("button", { name: "Open auth" });
    await user.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Welcome back" });
    expect((dialog as HTMLElement).inert).not.toBe(true);
    expect(dialog.closest("[inert]")).toBeNull();
    expect((trigger as HTMLElement).inert).toBe(true);
    const input = screen.getByRole("textbox", { name: "Identifier" });
    await user.type(input, "alice@example.com");
    expect(input).toHaveValue("alice@example.com");
  });

  it("calls onClose on Escape", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <Harness onClose={onClose} />
      </I18nProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Open auth" }));

    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("wraps Tab focus inside the dialog", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <Harness onClose={vi.fn()} />
      </I18nProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Open auth" }));
    const close = screen.getByRole("button", { name: "Close dialog" });

    screen.getByRole("button", { name: "Create an account" }).focus();
    await user.tab();

    expect(close).toHaveFocus();
  });

  it("switches tabs and moves focus on ArrowRight", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <Harness onClose={vi.fn()} />
      </I18nProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Open auth" }));
    screen.getByRole("tab", { name: "Log in" }).focus();

    await user.keyboard("{ArrowRight}");

    const signup = screen.getByRole("tab", { name: "Sign up" });
    await waitFor(() => expect(signup).toHaveFocus());
    expect(signup).toHaveAttribute("aria-selected", "true");
  });

  it("returns focus to the trigger on close", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <Harness onClose={vi.fn()} />
      </I18nProvider>,
    );
    const trigger = screen.getByRole("button", { name: "Open auth" });
    trigger.focus();
    await user.click(trigger);

    await user.keyboard("{Escape}");

    expect(trigger).toHaveFocus();
  });
});

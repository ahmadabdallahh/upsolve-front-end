import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ApiError } from "@/lib/api/client";
import { ForgotPasswordForm } from "./forgot-password-form";
import en from "@/messages/en.json";

const mocks = vi.hoisted(() => ({
  forgot: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../hooks", () => ({
  useForgotPasswordMutation: () => ({ mutateAsync: mocks.forgot, isPending: false }),
}));

function renderForm() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <I18nProvider initialLocale="en" initialMessages={en}>
        <ForgotPasswordForm />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe("ForgotPasswordForm", () => {
  beforeEach(() => mocks.forgot.mockReset());
  afterEach(cleanup);

  it("preserves the entered email in the reset-password link", async () => {
    const user = userEvent.setup();
    renderForm();
    await user.type(screen.getByLabelText("Email"), "Coder@Example.com");
    expect(screen.getByRole("link", { name: "Reset password" })).toHaveAttribute(
      "href",
      "/reset-password?email=Coder%40Example.com",
    );
  });

  it("uses localized success copy instead of the server message", async () => {
    const user = userEvent.setup();
    mocks.forgot.mockResolvedValueOnce({ message: "English server message." });
    renderForm();
    await user.type(screen.getByLabelText("Email"), "coder@example.com");
    await user.click(screen.getByRole("button", { name: "Send reset token" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "If an account matches, password-reset instructions will be sent.",
    );
    expect(screen.getByRole("button", { name: "Try again in 60s" })).toBeDisabled();
  });

  it("handles 429 Retry-After cooldown with a localized error", async () => {
    const user = userEvent.setup();
    mocks.forgot.mockRejectedValueOnce(
      new ApiError("Too many", 429, "RATE_LIMITED", undefined, "5"),
    );
    renderForm();
    await user.type(screen.getByLabelText("Email"), "coder@example.com");
    await user.click(screen.getByRole("button", { name: "Send reset token" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Too many attempts. Wait and try again.",
    );
    expect(screen.getByRole("button", { name: "Try again in 5s" })).toBeDisabled();
  });
});

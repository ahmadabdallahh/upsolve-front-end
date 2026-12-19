import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ApiError } from "@/lib/api/client";
import { TwoFactorForm } from "./two-factor-form";
import en from "@/messages/en.json";

const mocks = vi.hoisted(() => ({
  verify: vi.fn(),
  resend: vi.fn(),
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../hooks", () => ({
  useVerifyTwoFactorMutation: () => ({ mutateAsync: mocks.verify, isPending: false }),
  useResendTwoFactorMutation: () => ({ mutateAsync: mocks.resend, isPending: false }),
}));

function renderForm() {
  const onVerified = vi.fn();
  const onBack = vi.fn();
  render(
    <I18nProvider initialLocale="en" initialMessages={en}>
      <TwoFactorForm
        email="coder@example.com"
        challengeToken="challenge-1"
        onVerified={onVerified}
        onBack={onBack}
      />
    </I18nProvider>,
  );
  return { onVerified, onBack };
}

describe("TwoFactorForm", () => {
  beforeEach(() => {
    mocks.verify.mockReset();
    mocks.resend.mockReset();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("focuses the code field and starts with a 60-second resend cooldown", async () => {
    vi.useFakeTimers();
    renderForm();
    expect(screen.getByLabelText("Verification code")).toHaveFocus();
    expect(screen.getByRole("button", { name: "Resend in 60s" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    act(() => {
      vi.advanceTimersByTime(1_000);
    });
    expect(screen.getByRole("button", { name: "Resend in 59s" })).toHaveTextContent(
      "Resend in 59s",
    );
  });

  it("sends the challenge token on resend and shows localized feedback", async () => {
    mocks.resend.mockResolvedValueOnce({ message: "English server message." });
    vi.useFakeTimers();
    renderForm();
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Resend code" }));
      await Promise.resolve();
    });
    expect(mocks.resend).toHaveBeenCalledWith({
      email: "coder@example.com",
      challengeToken: "challenge-1",
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      "A new code has been sent if two-factor is enabled.",
    );
  });

  it("maps invalid-code and rate-limit errors to local translations", async () => {
    const user = userEvent.setup();
    mocks.verify.mockRejectedValueOnce(
      new ApiError("Invalid code", 422, "INVALID_VERIFICATION_CODE"),
    );
    renderForm();
    await user.type(screen.getByLabelText("Verification code"), "038451");
    expect(await screen.findByRole("alert")).toHaveTextContent("The code is invalid or expired.");

    mocks.verify.mockRejectedValueOnce(new ApiError("Too many requests", 429, "RATE_LIMITED"));
    await user.click(screen.getByRole("button", { name: "Verify and sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Too many attempts. Wait and try again.",
    );

    mocks.verify.mockRejectedValueOnce(
      new ApiError("Account deactivated", 403, "ACCOUNT_DEACTIVATED"),
    );
    await user.click(screen.getByRole("button", { name: "Verify and sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("This account is deactivated.");

    mocks.verify.mockRejectedValueOnce(
      new ApiError("Verify email", 403, "EMAIL_VERIFICATION_REQUIRED"),
    );
    await user.click(screen.getByRole("button", { name: "Verify and sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Verify your email before linking Google.",
    );
  });
});

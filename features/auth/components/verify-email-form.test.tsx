import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { VerifyEmailForm } from "./verify-email-form";
import en from "@/messages/en.json";

const mocks = vi.hoisted(() => ({
  verify: vi.fn(),
  resend: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, push: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../hooks", () => ({
  useVerifyEmailMutation: () => ({ mutateAsync: mocks.verify, isPending: false }),
  useResendVerificationMutation: () => ({ mutateAsync: mocks.resend, isPending: false }),
}));

describe("VerifyEmailForm", () => {
  beforeEach(() => {
    mocks.verify.mockReset().mockResolvedValueOnce({ message: "Verified." });
    mocks.resend.mockReset();
    mocks.replace.mockReset();
  });
  afterEach(cleanup);

  it("navigates to login after successful verification", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <VerifyEmailForm initialEmail="coder@example.com" />
      </I18nProvider>,
    );

    await user.type(screen.getByLabelText("Verification code"), "038451");

    await waitFor(() => expect(mocks.verify).toHaveBeenCalled());
    await waitFor(() =>
      expect(mocks.replace).toHaveBeenCalledWith("/login?email=coder%40example.com&verified=1"),
    );
  });

  it("preserves a validated next destination through login", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <VerifyEmailForm initialEmail="coder@example.com" initialNext="/training?week=2" />
      </I18nProvider>,
    );

    await user.type(screen.getByLabelText("Verification code"), "038451");

    await waitFor(() =>
      expect(mocks.replace).toHaveBeenCalledWith(
        "/login?email=coder%40example.com&verified=1&next=%2Ftraining%3Fweek%3D2",
      ),
    );
  });

  it("drops an unsafe next destination", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <VerifyEmailForm initialEmail="coder@example.com" initialNext="https://evil.example/x" />
      </I18nProvider>,
    );

    await user.type(screen.getByLabelText("Verification code"), "038451");

    await waitFor(() =>
      expect(mocks.replace).toHaveBeenCalledWith("/login?email=coder%40example.com&verified=1"),
    );
  });
});

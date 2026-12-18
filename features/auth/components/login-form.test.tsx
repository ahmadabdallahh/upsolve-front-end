import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { LoginForm } from "./login-form";

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  verify: vi.fn(),
  resend: vi.fn(),
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock("../hooks", () => ({
  useLoginMutation: () => ({ mutateAsync: mocks.login, isPending: false }),
  useVerifyTwoFactorMutation: () => ({ mutateAsync: mocks.verify, isPending: false }),
  useResendTwoFactorMutation: () => ({ mutateAsync: mocks.resend, isPending: false }),
}));

function renderForm(onSuccess?: () => void) {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nProvider initialLocale="en">
        <LoginForm onSuccess={onSuccess} />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe("LoginForm", () => {
  beforeEach(() => {
    mocks.login.mockReset();
    mocks.verify.mockReset();
    mocks.resend.mockReset();
    mocks.push.mockReset();
  });
  afterEach(cleanup);

  it("renders Google sign-in and forgot-password links", () => {
    renderForm();
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Forgot password" })).toHaveAttribute("href", "/forgot-password");
  });

  it("transitions to the two-factor code step and signs in after verification", async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    mocks.login.mockResolvedValueOnce({
      twoFactorRequired: true,
      email: "coder@example.com",
      challengeToken: "challenge-1",
    });
    mocks.verify.mockResolvedValueOnce({
      id: "fc2ca7ec-42b7-4e31-b71d-76df5f5272ac",
      username: "coder_17",
      email: "coder@example.com",
      role: "user",
      isVerified: true,
      createdAt: "2026-01-03T10:15:00.000Z",
      twoFactorEnabled: true,
    });
    renderForm(onSuccess);

    await user.type(screen.getByLabelText("Username or email"), "coder_17");
    await user.type(screen.getByLabelText("Password"), "correct horse battery");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByText("Check your email")).toBeInTheDocument();
    expect(screen.getByText(/coder@example.com/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Continue with Google" })).not.toBeInTheDocument();

    await user.type(screen.getByLabelText("Verification code"), "038451");
    await user.click(screen.getByRole("button", { name: "Verify and sign in" }));

    expect(mocks.verify).toHaveBeenCalledWith({
      email: "coder@example.com",
      code: "038451",
      challengeToken: "challenge-1",
    });
    expect(onSuccess).toHaveBeenCalledOnce();
    expect(mocks.push).toHaveBeenCalledWith("/dashboard");
  });

  it("returns to the login form from the two-factor step", async () => {
    const user = userEvent.setup();
    mocks.login.mockResolvedValueOnce({
      twoFactorRequired: true,
      email: "coder@example.com",
      challengeToken: "challenge-1",
    });
    renderForm();

    await user.type(screen.getByLabelText("Username or email"), "coder_17");
    await user.type(screen.getByLabelText("Password"), "correct horse battery");
    await user.click(screen.getByRole("button", { name: "Log in" }));
    await screen.findByText("Check your email");

    await user.click(screen.getByRole("button", { name: "Use another account" }));

    await waitFor(() => expect(screen.getByLabelText("Username or email")).toBeInTheDocument());
  });
});

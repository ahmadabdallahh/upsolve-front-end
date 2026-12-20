import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ApiError } from "@/lib/api/client";
import { LoginForm } from "./login-form";
import en from "@/messages/en.json";

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  verify: vi.fn(),
  resend: vi.fn(),
  reactivate: vi.fn(),
  landing: vi.fn(async () => "/dashboard"),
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
  useReactivateAccountMutation: () => ({ mutateAsync: mocks.reactivate, isPending: false }),
  usePostLoginRoute: () => mocks.landing,
}));

function renderForm(
  onSuccess?: () => void,
  props: Partial<React.ComponentProps<typeof LoginForm>> = {},
) {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nProvider initialLocale="en" initialMessages={en}>
        <LoginForm onSuccess={onSuccess} {...props} />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe("LoginForm", () => {
  beforeEach(() => {
    mocks.login.mockReset();
    mocks.verify.mockReset();
    mocks.resend.mockReset();
    mocks.reactivate.mockReset();
    mocks.landing.mockReset().mockResolvedValue("/dashboard");
    mocks.push.mockReset();
  });
  afterEach(cleanup);

  it("renders Google sign-in and forgot-password links", () => {
    renderForm();
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Forgot password" })).toHaveAttribute(
      "href",
      "/forgot-password",
    );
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

    await waitFor(() =>
      expect(mocks.verify).toHaveBeenCalledWith({
        email: "coder@example.com",
        code: "038451",
        challengeToken: "challenge-1",
      }),
    );
    expect(onSuccess).toHaveBeenCalledOnce();
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/dashboard"));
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

  it("offers public reactivation when login returns ACCOUNT_DEACTIVATED", async () => {
    const user = userEvent.setup();
    mocks.login.mockRejectedValueOnce(new ApiError("Deactivated", 403, "ACCOUNT_DEACTIVATED"));
    mocks.reactivate.mockResolvedValueOnce({
      user: {
        id: "fc2ca7ec-42b7-4e31-b71d-76df5f5272ac",
        username: "coder_17",
        email: "coder@example.com",
      },
      message: "Account reactivated.",
    });
    renderForm();

    await user.type(screen.getByLabelText("Username or email"), "coder@example.com");
    await user.type(screen.getByLabelText("Password"), "correct horse battery");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(
      await screen.findByRole("heading", { name: "Reactivate your account" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveValue("coder@example.com");
    await user.click(screen.getByRole("button", { name: "Reactivate account" }));

    await waitFor(() =>
      expect(mocks.reactivate).toHaveBeenCalledWith({
        email: "coder@example.com",
        password: "correct horse battery",
      }),
    );
    expect(await screen.findByRole("button", { name: "Log in" })).toBeInTheDocument();
  });

  it("routes to the preference default landing page after login", async () => {
    const user = userEvent.setup();
    mocks.landing.mockResolvedValueOnce("/settings");
    mocks.login.mockResolvedValueOnce({
      user: {
        id: "fc2ca7ec-42b7-4e31-b71d-76df5f5272ac",
        username: "coder_17",
        email: "coder@example.com",
        role: "user",
        isVerified: true,
        createdAt: "2026-01-03T10:15:00.000Z",
      },
    });
    renderForm();

    await user.type(screen.getByLabelText("Username or email"), "coder_17");
    await user.type(screen.getByLabelText("Password"), "correct horse battery");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/settings"));
  });

  it("preserves a validated next destination when login requires email verification", async () => {
    const user = userEvent.setup();
    mocks.login.mockRejectedValueOnce(new ApiError("Verify", 403, "EMAIL_VERIFICATION_REQUIRED"));
    renderForm(undefined, {
      initialIdentifier: "coder@example.com",
      initialNext: "/reports/analysis-1?tab=topics",
    });

    await user.type(screen.getByLabelText("Password"), "correct horse battery");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith(
        "/verify-email?email=coder%40example.com&next=%2Freports%2Fanalysis-1%3Ftab%3Dtopics",
      ),
    );
  });

  it("rejects an external next destination after login", async () => {
    const user = userEvent.setup();
    mocks.login.mockResolvedValueOnce({
      user: {
        id: "fc2ca7ec-42b7-4e31-b71d-76df5f5272ac",
        username: "coder_17",
        email: "coder@example.com",
        role: "user",
        isVerified: true,
        createdAt: "2026-01-03T10:15:00.000Z",
      },
    });
    renderForm(undefined, { initialNext: "//evil.example/reports" });

    await user.type(screen.getByLabelText("Username or email"), "coder_17");
    await user.type(screen.getByLabelText("Password"), "correct horse battery");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    await waitFor(() => expect(mocks.landing).toHaveBeenCalled());
    expect(mocks.push).toHaveBeenCalledWith("/dashboard");
  });

  it("honours a validated next destination after two-factor verification", async () => {
    const user = userEvent.setup();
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
    renderForm(undefined, { initialNext: "/training?week=1" });

    await user.type(screen.getByLabelText("Username or email"), "coder_17");
    await user.type(screen.getByLabelText("Password"), "correct horse battery");
    await user.click(screen.getByRole("button", { name: "Log in" }));
    await screen.findByText("Check your email");
    await user.type(screen.getByLabelText("Verification code"), "038451");

    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/training?week=1"));
  });
});

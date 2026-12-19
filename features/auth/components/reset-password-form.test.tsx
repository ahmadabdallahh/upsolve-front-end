import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ResetPasswordForm } from "./reset-password-form";
import en from "@/messages/en.json";

const mocks = vi.hoisted(() => ({
  reset: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../hooks", () => ({
  useResetPasswordMutation: () => ({ mutateAsync: mocks.reset, isPending: false }),
}));

const token = "A".repeat(43);

describe("ResetPasswordForm", () => {
  beforeEach(() => {
    mocks.reset.mockReset();
    mocks.replace.mockReset();
  });
  afterEach(cleanup);

  it("trims a pasted token, prefills email, and shows the success panel with a login link", async () => {
    const user = userEvent.setup();
    mocks.reset.mockResolvedValueOnce(undefined);
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <I18nProvider initialLocale="en" initialMessages={en}>
          <ResetPasswordForm initialEmail="coder@example.com" initialToken={`  ${token}  `} />
        </I18nProvider>
      </QueryClientProvider>,
    );
    expect(screen.getByLabelText("Email")).toHaveValue("coder@example.com");
    await user.type(screen.getByLabelText("New password"), "a".repeat(12));
    await user.type(screen.getByLabelText("Confirm new password"), "a".repeat(12));
    await user.click(screen.getByRole("button", { name: "Reset password" }));

    await waitFor(() =>
      expect(mocks.reset).toHaveBeenCalledWith({
        email: "coder@example.com",
        token,
        newPassword: "a".repeat(12),
      }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Password reset. Log in with your new password.",
    );
    expect(screen.getByRole("link", { name: "Go to login" })).toHaveAttribute("href", "/login");
    expect(mocks.replace).toHaveBeenCalledWith("/login");
    expect(screen.queryByRole("button", { name: "Reset password" })).not.toBeInTheDocument();
  });

  it("strips email and token query params from the URL after reading them", async () => {
    window.history.replaceState(
      null,
      "",
      "/reset-password?email=coder%40example.com&token=secret&next=1",
    );
    render(
      <QueryClientProvider client={new QueryClient()}>
        <I18nProvider initialLocale="en" initialMessages={en}>
          <ResetPasswordForm initialEmail="coder@example.com" initialToken="secret" />
        </I18nProvider>
      </QueryClientProvider>,
    );
    await waitFor(() => expect(window.location.search).toBe("?next=1"));
    expect(screen.getByLabelText("Email")).toHaveValue("coder@example.com");
  });

  it("translates INVALID_RESET_TOKEN validation without comparing English text", async () => {
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <I18nProvider initialLocale="en" initialMessages={en}>
          <ResetPasswordForm initialEmail="coder@example.com" initialToken="short" />
        </I18nProvider>
      </QueryClientProvider>,
    );
    await user.type(screen.getByLabelText("New password"), "a".repeat(12));
    await user.type(screen.getByLabelText("Confirm new password"), "a".repeat(12));
    await user.click(screen.getByRole("button", { name: "Reset password" }));
    expect(await screen.findByText("This reset token is invalid or expired.")).toBeInTheDocument();
  });
});

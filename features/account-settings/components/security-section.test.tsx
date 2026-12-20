import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ApiError } from "@/lib/api/client";
import { SecuritySection } from "./security-section";
import en from "@/messages/en.json";

const mocks = vi.hoisted(() => ({
  session: {
    data: {
      id: "fc2ca7ec-42b7-4e31-b71d-76df5f5272ac",
      username: "coder_17",
      email: "coder@example.com",
      role: "user",
      isVerified: true,
      createdAt: "2026-01-03T10:15:00.000Z",
      twoFactorEnabled: false,
    },
  },
  enable: vi.fn(),
  confirm: vi.fn(),
  disable: vi.fn(),
  unlink: vi.fn(),
  googleLinkUrl: vi.fn(() => "http://localhost:8000/api/v1/auth/google/link"),
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock("@/lib/api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/client")>();
  return { ...actual, getCsrfToken: vi.fn(async () => "csrf-token") };
});
vi.mock("@/features/auth/hooks", () => ({
  useSessionQuery: () => mocks.session,
  useSessionExpiredRedirect: () => false,
}));
vi.mock("@/features/auth/api", () => ({
  googleLinkUrl: mocks.googleLinkUrl,
}));
vi.mock("../hooks", () => ({
  useChangePasswordMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useRequestEmailChangeMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useConfirmEmailChangeMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useGoogleAccountsQuery: () => ({
    data: { accounts: [] },
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    isFetching: false,
  }),
  useUnlinkGoogleMutation: () => ({ mutateAsync: mocks.unlink, isPending: false }),
  useEnableTwoFactorMutation: () => ({ mutateAsync: mocks.enable, isPending: false }),
  useConfirmTwoFactorMutation: () => ({ mutateAsync: mocks.confirm, isPending: false }),
  useDisableTwoFactorMutation: () => ({ mutateAsync: mocks.disable, isPending: false }),
}));

function renderSection() {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nProvider initialLocale="en" initialMessages={en}>
        <SecuritySection />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe("SecuritySection two-factor settings", () => {
  beforeEach(() => {
    mocks.session.data.twoFactorEnabled = false;
    mocks.enable.mockReset();
    mocks.confirm.mockReset();
    mocks.disable.mockReset();
    mocks.googleLinkUrl.mockImplementation(() => "http://localhost:8000/api/v1/auth/google/link");
  });
  afterEach(() => {
    cleanup();
    window.history.replaceState(null, "", "/");
  });

  it("enables two-factor through password and code confirmation steps", async () => {
    const user = userEvent.setup();
    mocks.enable.mockResolvedValueOnce({ message: "Verification code sent." });
    mocks.confirm.mockResolvedValueOnce({
      user: { ...mocks.session.data, twoFactorEnabled: true },
    });
    renderSection();

    expect(screen.getByText("Disabled")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Enable two-factor" }));
    const section = within(
      screen.getByRole("heading", { name: "Two-factor authentication" }).closest("section")!,
    );
    expect(section.getByLabelText("Current password")).toHaveFocus();
    await user.type(section.getByLabelText("Current password"), "secret-password");
    await user.click(screen.getByRole("button", { name: "Enable two-factor" }));

    expect(mocks.enable).toHaveBeenCalledWith({ password: "secret-password" });
    expect(await screen.findByText("Confirm two-factor setup")).toBeInTheDocument();
    expect(section.getByLabelText("Verification code")).toHaveFocus();

    await user.type(section.getByLabelText("Verification code"), "038451");
    await user.click(screen.getByRole("button", { name: "Confirm setup" }));

    await waitFor(() => expect(mocks.confirm).toHaveBeenCalledWith({ code: "038451" }));
  });

  it("allows Google-only accounts to leave password blank while enabling", async () => {
    const user = userEvent.setup();
    mocks.enable.mockResolvedValueOnce({ message: "Verification code sent." });
    renderSection();

    await user.click(screen.getByRole("button", { name: "Enable two-factor" }));
    await user.click(screen.getByRole("button", { name: "Enable two-factor" }));

    await waitFor(() => expect(mocks.enable).toHaveBeenCalledWith({}));
  });

  it("disables two-factor when enabled", async () => {
    const user = userEvent.setup();
    mocks.session.data.twoFactorEnabled = true;
    mocks.disable.mockResolvedValueOnce({
      user: { ...mocks.session.data, twoFactorEnabled: false },
    });
    renderSection();

    expect(screen.getByText("Enabled")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Disable two-factor" }));
    await user.click(screen.getByRole("button", { name: "Disable two-factor" }));

    await waitFor(() => expect(mocks.disable).toHaveBeenCalledWith({}));
  });

  it.each([
    ["REAUTH_REQUIRED", "Re-enter your password or sign in with Google again, then retry."],
    [
      "INVALID_CURRENT_PASSWORD",
      "Current password is incorrect. Local accounts need their password.",
    ],
    ["TWO_FACTOR_ALREADY_ENABLED", "Two-factor authentication is already enabled."],
  ])("maps %s to a localized settings error", async (code, expected) => {
    const user = userEvent.setup();
    mocks.enable.mockRejectedValueOnce(new ApiError("English backend message", 403, code));
    renderSection();

    await user.click(screen.getByRole("button", { name: "Enable two-factor" }));
    await user.click(screen.getByRole("button", { name: "Enable two-factor" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(expected);
  });

  it("navigates to the Google link URL and shows an error if the URL is missing", async () => {
    const user = userEvent.setup();
    mocks.googleLinkUrl.mockImplementation(() => "#google-link");
    window.sessionStorage.clear();
    renderSection();
    await user.click(screen.getByRole("button", { name: "Link Google account" }));
    await waitFor(() => expect(mocks.googleLinkUrl).toHaveBeenCalled());
    await waitFor(() => expect(window.location.hash).toBe("#google-link"));
    expect(window.sessionStorage.getItem("oauthIntent")).toBe("link");
    cleanup();
    window.history.replaceState(null, "", "/");
    mocks.googleLinkUrl.mockImplementation(() => {
      throw new Error("missing base URL");
    });
    renderSection();
    await user.click(screen.getByRole("button", { name: "Link Google account" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not start Google linking. Try again.",
    );
    expect(window.sessionStorage.getItem("oauthIntent")).toBeNull();
  });

  it("focuses the first field and returns focus to the action on cancel", async () => {
    const user = userEvent.setup();
    renderSection();
    const action = screen.getByRole("button", { name: "Enable two-factor" });
    await user.click(action);
    const section = within(
      screen.getByRole("heading", { name: "Two-factor authentication" }).closest("section")!,
    );
    expect(section.getByLabelText("Current password")).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(await screen.findByRole("button", { name: "Enable two-factor" })).toHaveFocus();
  });

  it("disables password change until both password fields are filled", async () => {
    const user = userEvent.setup();
    renderSection();
    const submit = screen.getByRole("button", { name: "Change password" });
    expect(submit).toBeDisabled();

    await user.type(screen.getByLabelText("New password"), "a-new-password-123");
    expect(submit).toBeDisabled();
    await user.type(screen.getByLabelText("Confirm password"), "a-new-password-123");
    expect(submit).toBeEnabled();
  });
});

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { queryKeys } from "@/lib/api/query-keys";
import { OAuthCallback } from "./oauth-callback";
import { CALLBACK_COPY_KEYS, OAUTH_LINK_INTENT_KEY, callbackKind, setOAuthLinkIntent } from "../oauth-callback-status";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  getSessionUser: vi.fn(),
  assign: vi.fn(),
  verify: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/features/account-settings/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/account-settings/api")>();
  return {
    ...actual,
    getPreferences: vi.fn(async () => ({
      preferences: {
        theme: "system",
        language: "en",
        timezone: "UTC",
        dateFormat: "mdy",
        defaultLandingPage: "dashboard",
        tableDensity: "comfortable",
        defaultAnalysisStatus: "all",
        notifications: {
          securityAlerts: true,
          analysisEmails: true,
          weeklySummary: true,
          productUpdates: true,
          mentions: true,
        },
      },
    })),
  };
});
vi.mock("../api", async () => {
  const actual = await vi.importActual<typeof import("../api")>("../api");
  return { ...actual, getSessionUser: mocks.getSessionUser };
});
vi.mock("../hooks", () => ({
  useVerifyTwoFactorMutation: () => ({ mutateAsync: mocks.verify, isPending: false }),
  useResendTwoFactorMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

function renderCallback(status: string, code?: string, email?: string, challengeToken?: string) {
  const queryClient = new QueryClient();
  const view = render(
    <QueryClientProvider client={queryClient}>
      <I18nProvider initialLocale="en">
        <OAuthCallback status={status} code={code} email={email} challengeToken={challengeToken} />
      </I18nProvider>
    </QueryClientProvider>,
  );
  return { ...view, queryClient };
}

const sessionUser = {
  id: "fc2ca7ec-42b7-4e31-b71d-76df5f5272ac",
  username: "coder_17",
  email: "coder@example.com",
  isVerified: true,
  createdAt: "2026-01-03T10:15:00.000Z",
};

describe("OAuthCallback", () => {
  afterEach(() => {
    cleanup();
    mocks.replace.mockReset();
    mocks.getSessionUser.mockReset();
    mocks.verify.mockReset();
    mocks.assign.mockReset();
    window.sessionStorage.clear();
    vi.useRealTimers();
  });

  it.each([
    ["ACCOUNT_DEACTIVATED", "This account is deactivated."],
    ["EMAIL_VERIFICATION_REQUIRED", "Verify your email before linking Google."],
    ["OAUTH_EMAIL_MISMATCH", "Use the Google account with the same verified email."],
    ["OAUTH_ACCOUNT_ALREADY_LINKED", "A Google account is already linked to this account."],
    ["BAD_REQUEST", "The Google sign-in request was invalid or expired."],
    ["RATE_LIMITED", "Too many Google attempts."],
    ["OAUTH_FAILED", "Google sign-in could not be completed."],
    ["UNKNOWN", "Google sign-in failed. Try again."],
  ])("maps error code %s", (code, expectedText) => {
    renderCallback("error", code);
    expect(screen.getByRole("alert")).toHaveTextContent(expectedText);
    expect(screen.getByRole("button", { name: "Try Google again" })).toBeInTheDocument();
  });

  it.each([
    ["ACCOUNT_LINK_REQUIRED", "An account with this email already exists."],
    ["AUTH_REQUIRED", "Sign in first, then link Google."],
  ])("shows a Log in action for %s instead of retrying", (code, expected) => {
    renderCallback("error", code);
    expect(screen.getByRole("alert")).toHaveTextContent(expected);
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
    expect(screen.queryByRole("button", { name: "Try Google again" })).not.toBeInTheDocument();
  });

  it("retries verified login errors through the Google login URL", () => {
    const original = window.location;
    Object.defineProperty(window, "location", { configurable: true, value: { ...original, assign: mocks.assign } });
    try {
      renderCallback("error", "EMAIL_VERIFICATION_REQUIRED");
      fireEvent.click(screen.getByRole("button", { name: "Try Google again" }));
      expect(mocks.assign).toHaveBeenCalledWith("http://localhost:8000/api/v1/auth/google");
    } finally {
      Object.defineProperty(window, "location", { configurable: true, value: original });
    }
  });

  it("retries link-only callback errors through the Google link URL only for link intent", () => {
    const original = window.location;
    Object.defineProperty(window, "location", { configurable: true, value: { ...original, assign: mocks.assign } });
    try {
      setOAuthLinkIntent();
      renderCallback("error", "OAUTH_EMAIL_MISMATCH");
      fireEvent.click(screen.getByRole("button", { name: "Try Google again" }));
      expect(mocks.assign).toHaveBeenCalledWith("http://localhost:8000/api/v1/auth/google/link");
      expect(window.sessionStorage.getItem(OAUTH_LINK_INTENT_KEY)).toBeNull();
    } finally {
      Object.defineProperty(window, "location", { configurable: true, value: original });
    }
  });

  it("uses the Google link URL for EMAIL_VERIFICATION_REQUIRED when linking with intent", () => {
    const original = window.location;
    Object.defineProperty(window, "location", { configurable: true, value: { ...original, assign: mocks.assign } });
    try {
      setOAuthLinkIntent();
      renderCallback("error", "EMAIL_VERIFICATION_REQUIRED");
      fireEvent.click(screen.getByRole("button", { name: "Try Google again" }));
      expect(mocks.assign).toHaveBeenCalledWith("http://localhost:8000/api/v1/auth/google/link");
    } finally {
      Object.defineProperty(window, "location", { configurable: true, value: original });
    }
  });

  it("clears previous account caches before storing the OAuth session and strips secret query params", async () => {
    window.history.replaceState(null, "", "/auth/callback?status=success&email=coder@example.com&challengeToken=secret-token");
    mocks.getSessionUser.mockResolvedValue(sessionUser);
    const { queryClient } = renderCallback("success");
    queryClient.setQueryData(["analyses", "history"], { pages: [] });
    queryClient.setQueryData(queryKeys.aiSettings, { preference: null });

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(window.location.search).toBe("?status=success");
    await act(async () => {
      await Promise.resolve();
    });
    expect(queryClient.getQueryData(["analyses", "history"])).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.aiSettings)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.session)).toEqual(sessionUser);
  });

  it("shows the success state with a Continue button and no auto-redirect timer", async () => {
    mocks.getSessionUser.mockResolvedValue(sessionUser);
    vi.useFakeTimers();
    renderCallback("success");
    expect(screen.getByRole("button", { name: "Continue" })).toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();
    await act(async () => {
      await Promise.resolve();
      vi.advanceTimersByTime(2_000);
    });
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(mocks.getSessionUser).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(mocks.replace).toHaveBeenCalledWith("/dashboard");
  });

  it("shows the linked state and continues to settings", () => {
    mocks.getSessionUser.mockResolvedValue(sessionUser);
    renderCallback("linked");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(mocks.replace).toHaveBeenCalledWith("/settings");
  });

  it("verifies the two-factor form for status=two_factor and redirects to the dashboard", async () => {
    const user = userEvent.setup();
    mocks.verify.mockResolvedValueOnce(sessionUser);
    renderCallback("two_factor", undefined, "coder@example.com", "challenge-1");
    expect(screen.getByRole("heading", { name: "Check your email" })).toBeInTheDocument();
    expect(screen.getByLabelText("Verification code")).toHaveFocus();
    await user.type(screen.getByLabelText("Verification code"), "038451");
    await user.click(screen.getByRole("button", { name: "Verify and sign in" }));
    expect(mocks.verify).toHaveBeenCalledWith({
      email: "coder@example.com",
      code: "038451",
      challengeToken: "challenge-1",
    });
    expect(mocks.replace).toHaveBeenCalledWith("/dashboard");
    expect(CALLBACK_COPY_KEYS[callbackKind("two_factor")]).toEqual({
      title: "titleTwoFactor",
      body: "bodyTwoFactor",
    });
  });

  it("maps callback page copy keys for every status", () => {
    expect(CALLBACK_COPY_KEYS[callbackKind("success")].title).toBe("titleSuccess");
    expect(CALLBACK_COPY_KEYS[callbackKind("linked")].title).toBe("titleLinked");
    expect(CALLBACK_COPY_KEYS[callbackKind("two_factor")].title).toBe("titleTwoFactor");
    expect(CALLBACK_COPY_KEYS[callbackKind("error")].title).toBe("titleError");
  });
});

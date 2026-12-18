import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { OAuthCallback } from "./oauth-callback";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  getSessionUser: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../api", async () => {
  const actual = await vi.importActual<typeof import("../api")>("../api");
  return { ...actual, getSessionUser: mocks.getSessionUser };
});

function renderCallback(status: string, code?: string) {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nProvider initialLocale="en">
        <OAuthCallback status={status} code={code} />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe("OAuthCallback", () => {
  afterEach(() => {
    cleanup();
    mocks.getSessionUser.mockReset();
  });

  it.each([
    ["ACCOUNT_LINK_REQUIRED", "An account with this email already exists."],
    ["ACCOUNT_DEACTIVATED", "This account is deactivated."],
    ["EMAIL_VERIFICATION_REQUIRED", "Verify your email before linking Google."],
    ["OAUTH_EMAIL_MISMATCH", "Use the Google account with the same verified email."],
    ["RATE_LIMITED", "Too many Google attempts."],
    ["OAUTH_FAILED", "Google sign-in could not be completed."],
    ["UNKNOWN", "Google sign-in failed. Try again."],
  ])("maps error code %s", (code, expectedText) => {
    renderCallback("error", code);
    expect(screen.getByRole("alert")).toHaveTextContent(expectedText);
    expect(screen.getByRole("button", { name: "Try Google again" })).toBeInTheDocument();
  });

  it("shows the success state with a Continue button", () => {
    mocks.getSessionUser.mockResolvedValue({
      id: "fc2ca7ec-42b7-4e31-b71d-76df5f5272ac",
      username: "coder_17",
      email: "coder@example.com",
      isVerified: true,
      createdAt: "2026-01-03T10:15:00.000Z",
    });
    renderCallback("success");
    expect(screen.getByRole("heading", { name: "Signed in with Google." })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeInTheDocument();
  });

  it("shows the linked state with account settings copy", () => {
    mocks.getSessionUser.mockResolvedValue({
      id: "fc2ca7ec-42b7-4e31-b71d-76df5f5272ac",
      username: "coder_17",
      email: "coder@example.com",
      isVerified: true,
      createdAt: "2026-01-03T10:15:00.000Z",
    });
    renderCallback("linked");
    expect(screen.getByRole("heading", { name: "Google account linked." })).toBeInTheDocument();
    expect(screen.getByText("Redirecting you to account settings.")).toBeInTheDocument();
  });
});

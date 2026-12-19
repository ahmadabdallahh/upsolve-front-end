import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ApiError } from "@/lib/api/client";
import { TwoFactorSection } from "./two-factor-section";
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
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/features/auth/hooks", () => ({ useSessionQuery: () => mocks.session }));
vi.mock("../hooks", () => ({
  useEnableTwoFactorMutation: () => ({ mutateAsync: mocks.enable, isPending: false }),
  useConfirmTwoFactorMutation: () => ({ mutateAsync: mocks.confirm, isPending: false }),
  useDisableTwoFactorMutation: () => ({ mutateAsync: mocks.disable, isPending: false }),
}));

function renderSection() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <I18nProvider initialLocale="en" initialMessages={en}>
        <TwoFactorSection />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe("TwoFactorSection errors and focus", () => {
  beforeEach(() => {
    mocks.enable.mockReset();
    mocks.confirm.mockReset();
    mocks.disable.mockReset();
  });
  afterEach(cleanup);

  it.each([
    ["REAUTH_REQUIRED", "Re-enter your password or sign in with Google again, then retry."],
    [
      "INVALID_CURRENT_PASSWORD",
      "Current password is incorrect. Local accounts need their password.",
    ],
    ["TWO_FACTOR_ALREADY_ENABLED", "Two-factor authentication is already enabled."],
  ])("maps %s to a localized message", async (code, expected) => {
    const user = userEvent.setup();
    mocks.enable.mockRejectedValueOnce(new ApiError("English backend message", 403, code));
    renderSection();
    await user.click(screen.getByRole("button", { name: "Enable two-factor" }));
    await user.click(screen.getByRole("button", { name: "Enable two-factor" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(expected);
  });

  it("maps INVALID_VERIFICATION_CODE during confirmation", async () => {
    const user = userEvent.setup();
    mocks.enable.mockResolvedValueOnce({ message: "Sent." });
    mocks.confirm.mockRejectedValueOnce(
      new ApiError("English backend message", 422, "INVALID_VERIFICATION_CODE"),
    );
    renderSection();
    await user.click(screen.getByRole("button", { name: "Enable two-factor" }));
    await user.click(screen.getByRole("button", { name: "Enable two-factor" }));
    await screen.findByText("Confirm two-factor setup");
    const section = within(
      screen.getByRole("heading", { name: "Two-factor authentication" }).closest("section")!,
    );
    expect(section.getByLabelText("Verification code")).toHaveFocus();
    await user.type(section.getByLabelText("Verification code"), "038451");
    await user.click(screen.getByRole("button", { name: "Confirm setup" }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "The verification code is invalid or expired.",
      ),
    );
  });

  it("moves focus on step change and returns it on cancel", async () => {
    const user = userEvent.setup();
    renderSection();
    await user.click(screen.getByRole("button", { name: "Enable two-factor" }));
    expect(screen.getByLabelText("Current password")).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(await screen.findByRole("button", { name: "Enable two-factor" })).toHaveFocus();
  });
});

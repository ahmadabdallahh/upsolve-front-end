import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { SecuritySection } from "./security-section";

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

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock("@/features/auth/hooks", () => ({
  useSessionQuery: () => mocks.session,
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
  useUnlinkGoogleMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useEnableTwoFactorMutation: () => ({ mutateAsync: mocks.enable, isPending: false }),
  useConfirmTwoFactorMutation: () => ({ mutateAsync: mocks.confirm, isPending: false }),
  useDisableTwoFactorMutation: () => ({ mutateAsync: mocks.disable, isPending: false }),
}));

function renderSection() {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nProvider initialLocale="en">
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
  });
  afterEach(cleanup);

  it("enables two-factor through password and code confirmation steps", async () => {
    const user = userEvent.setup();
    mocks.enable.mockResolvedValueOnce({ message: "Verification code sent." });
    mocks.confirm.mockResolvedValueOnce({ user: { ...mocks.session.data, twoFactorEnabled: true } });
    renderSection();

    expect(screen.getByText("Disabled")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Enable two-factor" }));
    const section = within(screen.getByRole("heading", { name: "Two-factor authentication" }).closest("section")!);
    await user.type(section.getByLabelText("Current password"), "secret-password");
    await user.click(screen.getByRole("button", { name: "Enable two-factor" }));

    expect(mocks.enable).toHaveBeenCalledWith({ password: "secret-password" });
    expect(await screen.findByText("Confirm two-factor setup")).toBeInTheDocument();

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
    mocks.disable.mockResolvedValueOnce({ user: { ...mocks.session.data, twoFactorEnabled: false } });
    renderSection();

    expect(screen.getByText("Enabled")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Disable two-factor" }));
    await user.click(screen.getByRole("button", { name: "Disable two-factor" }));

    await waitFor(() => expect(mocks.disable).toHaveBeenCalledWith({}));
  });
});

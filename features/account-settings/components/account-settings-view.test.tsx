import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { AccountSettingsView } from "./account-settings-view";

const user = {
  id: "fc2ca7ec-42b7-4e31-b71d-76df5f5272ac",
  username: "coder_17",
  email: "coder@example.com",
  codeforcesHandle: null,
  isVerified: true,
  createdAt: "2026-01-03T10:15:00.000Z",
  displayName: null,
  bio: null,
  links: {},
  avatarUrl: null,
  deactivatedAt: null,
};

const preferences = {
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
};

const idleMutation = { mutateAsync: vi.fn(), isPending: false };
const idleQuery = { data: undefined, isPending: false, isError: false, error: null, refetch: vi.fn(), isFetching: false };

vi.mock("@/features/auth/hooks", () => ({ useSessionQuery: () => ({ data: user }), useSessionExpiredRedirect: () => false }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("../hooks", () => ({
  useUpdateProfileMutation: () => idleMutation,
  useUploadAvatarMutation: () => idleMutation,
  useRemoveAvatarMutation: () => idleMutation,
  useUsernameAvailabilityQuery: () => ({ ...idleQuery, data: undefined }),
  usePreferencesQuery: () => ({ ...idleQuery, data: { preferences } }),
  useUpdatePreferencesMutation: () => idleMutation,
  useResetPreferencesMutation: () => idleMutation,
  useChangePasswordMutation: () => idleMutation,
  useRequestEmailChangeMutation: () => idleMutation,
  useConfirmEmailChangeMutation: () => idleMutation,
  useGoogleAccountsQuery: () => ({ ...idleQuery, data: { accounts: [] } }),
  useUnlinkGoogleMutation: () => idleMutation,
  useSessionsQuery: () => ({ ...idleQuery, data: { sessions: [] } }),
  useRevokeOtherSessionsMutation: () => idleMutation,
  useRevokeSessionMutation: () => idleMutation,
  useActivityQuery: () => ({ ...idleQuery, data: { pages: [{ events: [], nextCursor: null }] }, fetchNextPage: vi.fn(), hasNextPage: false, isFetchingNextPage: false }),
  useDeactivateMutation: () => idleMutation,
  useReactivateMutation: () => idleMutation,
  useEnableTwoFactorMutation: () => idleMutation,
  useConfirmTwoFactorMutation: () => idleMutation,
  useDisableTwoFactorMutation: () => idleMutation,
}));

function renderView() {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nProvider initialLocale="en">
        <AccountSettingsView />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe("AccountSettingsView", () => {
  afterEach(cleanup);

  it("starts on the profile section with an editable username", () => {
    renderView();
    expect(screen.getByRole("heading", { name: /Your account/ })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Username" })).toHaveValue("coder_17");
    expect(screen.getByRole("button", { name: "Save profile" })).toBeInTheDocument();
  });

  it("switches to preferences and shows notification toggles", async () => {
    const userEventSetup = userEvent.setup();
    renderView();
    await userEventSetup.click(screen.getByRole("button", { name: "Preferences" }));

    expect(screen.getByRole("combobox", { name: "Theme" })).toHaveValue("system");
    expect(screen.getByRole("checkbox", { name: /Analysis emails/ })).toBeChecked();
    expect(screen.getByRole("button", { name: "Reset to defaults" })).toBeInTheDocument();
  });

  it("shows empty states for sessions and activity", async () => {
    const userEventSetup = userEvent.setup();
    renderView();
    await userEventSetup.click(screen.getByRole("button", { name: "Sessions & activity" }));

    expect(screen.getByText("No active sessions.")).toBeInTheDocument();
    expect(screen.getByText("No security events yet.")).toBeInTheDocument();
  });

  it("offers JSON and CSV export in the data section", async () => {
    const userEventSetup = userEvent.setup();
    renderView();
    await userEventSetup.click(screen.getByRole("button", { name: "Data & account" }));

    expect(screen.getByRole("button", { name: "Download JSON" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download CSV" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Deactivate account" })).toBeInTheDocument();
  });
});

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import type { AiSettings } from "@/lib/api/contracts";
import en from "@/messages/en.json";
import { SettingsView } from "./settings-view";

const mocks = vi.hoisted(() => ({
  deleteKey: vi.fn(),
  setPreference: vi.fn(),
  saveKey: vi.fn(),
}));

const settings: AiSettings = {
  catalog: {
    capabilities: ["fast", "reasoning", "coding"],
    tiers: ["free", "paid"],
    providers: [
      {
        id: "gemini",
        label: "Gemini",
        kind: "gemini",
        baseUrl: null,
        models: [
          {
            id: "gemini-2.5-flash",
            label: "Gemini Flash",
            tier: "free",
            capabilities: ["fast"],
          },
        ],
      },
    ],
  },
  credentials: [
    {
      provider: "gemini",
      keyLast4: "1234",
      status: "valid",
      lastValidatedAt: null,
      baseUrl: null,
      customName: null,
      customModels: [],
    },
  ],
  preference: null,
};

const messages = {
  ...en,
  Ai: {
    ...en.Ai,
    stepUp: {
      label: "Current password",
      hint: "Required for password accounts.",
      reauthRequired: "Re-enter your password or sign in with Google again, then retry.",
      invalidCurrentPassword: "Current password is incorrect.",
    },
  },
} as typeof en;

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/features/auth/hooks", () => ({ useSessionExpiredRedirect: () => false }));
vi.mock("./quota-notice", () => ({ AiQuotaNotice: () => <div data-testid="quota" /> }));
vi.mock("../hooks", () => ({
  useAiSettingsQuery: () => ({
    data: settings,
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    isFetching: false,
  }),
  useDeleteAiKeyMutation: () => ({ mutateAsync: mocks.deleteKey, isPending: false }),
  useSetAiPreferenceMutation: () => ({ mutateAsync: mocks.setPreference, isPending: false }),
  useSaveAiKeyMutation: () => ({ mutateAsync: mocks.saveKey, isPending: false }),
}));

describe("SettingsView BYOK step-up", () => {
  afterEach(() => {
    cleanup();
    mocks.deleteKey.mockReset();
    mocks.setPreference.mockReset();
  });

  it("explains the server AI section request quota and analysis rate limit", () => {
    render(
      <I18nProvider initialLocale="en" initialMessages={messages}>
        <SettingsView />
      </I18nProvider>,
    );

    expect(
      screen.getByRole("heading", { name: "Server AI section requests today" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/50 per day/)).toBeInTheDocument();
    expect(screen.getByText(/1,000 AI section requests per day/)).toBeInTheDocument();
    expect(screen.getByText(/Up to 10 new analyses can be started per hour/)).toBeInTheDocument();
  });

  it("collects the current password for key deletion and default model changes", async () => {
    mocks.deleteKey.mockResolvedValueOnce({ provider: "gemini" });
    mocks.setPreference.mockResolvedValueOnce({
      provider: "gemini",
      model: "gemini-2.5-flash",
    });
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en" initialMessages={messages}>
        <SettingsView />
      </I18nProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Delete key" }));
    const deletePassword = document.getElementById("ai-delete-password-gemini");
    if (!deletePassword) throw new Error("delete password field missing");
    await user.type(deletePassword, "delete-secret");
    await user.click(screen.getByRole("button", { name: "Delete Gemini key?" }));
    await waitFor(() =>
      expect(mocks.deleteKey).toHaveBeenCalledWith({
        provider: "gemini",
        password: "delete-secret",
      }),
    );

    const preferencePassword = document.getElementById("ai-preference-password");
    if (!preferencePassword) throw new Error("preference password field missing");
    await user.type(preferencePassword, "pref-secret");
    await user.click(screen.getByRole("button", { name: "Save default" }));
    await waitFor(() =>
      expect(mocks.setPreference).toHaveBeenCalledWith({
        provider: "gemini",
        model: "gemini-2.5-flash",
        password: "pref-secret",
      }),
    );
  });
});

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import en from "@/messages/en.json";
import { ProviderKeyForm } from "./provider-key-form";

const mocks = vi.hoisted(() => ({ save: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/features/auth/hooks", () => ({ useSessionExpiredRedirect: () => false }));
vi.mock("../hooks", () => ({
  useSaveAiKeyMutation: () => ({ mutateAsync: mocks.save, isPending: false }),
}));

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

describe("ProviderKeyForm", () => {
  afterEach(() => {
    cleanup();
    mocks.save.mockReset();
  });

  it("collects the current password and sends it when saving a key", async () => {
    mocks.save.mockResolvedValueOnce({ provider: "gemini" });
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en" initialMessages={messages}>
        <ProviderKeyForm
          provider={{ id: "gemini", label: "Gemini", kind: "gemini", baseUrl: null, models: [] }}
        />
      </I18nProvider>,
    );

    expect(screen.getByLabelText("Current password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save key" })).toBeDisabled();
    await user.type(screen.getByLabelText("API key"), "key-1234");
    expect(screen.getByRole("button", { name: "Save key" })).toBeEnabled();
    await user.type(screen.getByLabelText("Current password"), "secret");
    await user.click(screen.getByRole("button", { name: "Save key" }));

    await waitFor(() =>
      expect(mocks.save).toHaveBeenCalledWith({
        provider: "gemini",
        payload: { apiKey: "key-1234", password: "secret" },
      }),
    );
  });

  it("shows a localized inline error for REAUTH_REQUIRED", async () => {
    const { ApiError } = await import("@/lib/api/client");
    mocks.save.mockRejectedValueOnce(new ApiError("reauth", 403, "REAUTH_REQUIRED"));
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en" initialMessages={messages}>
        <ProviderKeyForm
          provider={{ id: "gemini", label: "Gemini", kind: "gemini", baseUrl: null, models: [] }}
        />
      </I18nProvider>,
    );

    await user.type(screen.getByLabelText("API key"), "key-1234");
    await user.click(screen.getByRole("button", { name: "Save key" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Re-enter your password");
  });
});

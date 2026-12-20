import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SessionPreferencesSync } from "./session-preferences-sync";
import { preferencesResponseSchema } from "@/lib/api/contracts";

const api = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  getPreferences: vi.fn(),
}));

vi.mock("@/features/auth/api", () => ({
  getSessionUser: api.getSessionUser,
}));
vi.mock("@/features/account-settings/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/account-settings/api")>();
  return { ...actual, getPreferences: api.getPreferences };
});

const preferences = {
  theme: "light" as const,
  language: "en" as const,
  timezone: "UTC",
  dateFormat: "mdy" as const,
  defaultLandingPage: "dashboard" as const,
  tableDensity: "comfortable" as const,
  defaultAnalysisStatus: "all" as const,
  notifications: {
    securityAlerts: true,
    analysisEmails: true,
    weeklySummary: true,
    productUpdates: true,
    mentions: true,
  },
};

function renderSync() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <SessionPreferencesSync />
    </QueryClientProvider>,
  );
}

describe("SessionPreferencesSync", () => {
  afterEach(() => {
    cleanup();
    api.getSessionUser.mockReset();
    api.getPreferences.mockReset();
    document.documentElement.dataset.theme = "dark";
    window.localStorage.clear();
  });

  it("fetches and applies saved account theme once a session exists", async () => {
    document.documentElement.dataset.theme = "dark";
    api.getSessionUser.mockResolvedValueOnce({ id: "user-1", username: "coder" });
    api.getPreferences.mockResolvedValueOnce(preferencesResponseSchema.parse({ preferences }));

    renderSync();

    await waitFor(() => expect(document.documentElement.dataset.theme).toBe("light"));
    expect(api.getPreferences).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem("theme")).toBe("light");
  });

  it("does not fetch preferences for a guest", async () => {
    api.getSessionUser.mockRejectedValueOnce(new Error("unauthorized"));
    renderSync();

    await waitFor(() => expect(api.getSessionUser).toHaveBeenCalledTimes(1));
    expect(api.getPreferences).not.toHaveBeenCalled();
  });
});

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import type { Preferences } from "@/lib/api/contracts";
import { PreferencesSection } from "./preferences-section";
import en from "@/messages/en.json";

const messages = {
  ...en,
  Settings: {
    ...en.Settings,
    preferences: {
      ...en.Settings.preferences,
      unsavedChanges: "Unsaved changes",
    },
  },
} as typeof en;

const mocks = vi.hoisted(() => ({
  reset: vi.fn(),
  update: vi.fn(),
  toast: vi.fn(),
  refresh: vi.fn(),
}));

const savedPreferences: Preferences = {
  theme: "light",
  language: "ar",
  timezone: "Africa/Cairo",
  dateFormat: "dmy",
  defaultLandingPage: "settings",
  tableDensity: "compact",
  defaultAnalysisStatus: "failed",
  notifications: {
    securityAlerts: true,
    analysisEmails: false,
    weeklySummary: true,
    productUpdates: true,
    mentions: true,
  },
};

const defaultPreferences: Preferences = {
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

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));
vi.mock("sonner", () => ({
  toast: Object.assign((...args: unknown[]) => mocks.toast(...args), {
    success: (...args: unknown[]) => mocks.toast(...args),
    error: vi.fn(),
    info: vi.fn(),
  }),
}));
vi.mock("@/features/auth/hooks", () => ({
  useSessionExpiredRedirect: () => false,
}));
vi.mock("../hooks", () => ({
  usePreferencesQuery: () => ({
    data: { preferences: savedPreferences },
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    isFetching: false,
  }),
  useUpdatePreferencesMutation: () => ({ mutateAsync: mocks.update, isPending: false }),
  useResetPreferencesMutation: () => ({ mutateAsync: mocks.reset, isPending: false }),
}));

function renderPreferences() {
  return render(
    <I18nProvider initialLocale="en" initialMessages={messages}>
      <PreferencesSection />
    </I18nProvider>,
  );
}

describe("PreferencesSection", () => {
  beforeEach(() => {
    mocks.reset.mockReset().mockResolvedValue({ preferences: defaultPreferences });
    mocks.update.mockReset().mockResolvedValue({ preferences: savedPreferences });
    mocks.toast.mockReset();
    mocks.refresh.mockReset();
    document.documentElement.lang = "en";
    document.documentElement.dir = "ltr";
  });
  afterEach(cleanup);

  it("shows the weekly summary notification toggle", () => {
    renderPreferences();
    expect(screen.getByRole("checkbox", { name: /Weekly summary/ })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: /Security alerts/ })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: /Analysis emails/ })).not.toBeChecked();
  });

  it("confirms reset and offers an undo that restores previous preferences", async () => {
    const user = userEvent.setup();
    renderPreferences();

    await user.click(screen.getByRole("button", { name: "Reset to defaults" }));
    await user.click(screen.getByRole("button", { name: "Confirm reset all preferences" }));
    await waitFor(() => expect(mocks.reset).toHaveBeenCalledOnce());

    const toastCall = mocks.toast.mock.calls.find(
      (call) => (call[1] as { action?: { onClick?: () => void } })?.action?.onClick,
    );
    if (!toastCall) throw new Error("reset toast with undo action not found");
    const action = (toastCall[1] as { action: { onClick: () => void } }).action;
    action.onClick();

    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith(savedPreferences));
  });

  it("saves notification toggles from the notifications section", async () => {
    const user = userEvent.setup();
    renderPreferences();

    await user.click(screen.getByRole("checkbox", { name: /Weekly summary/ }));
    const saveButtons = screen.getAllByRole("button", { name: "Save preferences" });
    expect(saveButtons.length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();
    await user.click(saveButtons[saveButtons.length - 1]);

    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith(
        expect.objectContaining({
          notifications: expect.objectContaining({ weeklySummary: false }),
        }),
      ),
    );
  });

  it("previews theme and language without persisting and reverts unsaved previews on unmount", async () => {
    window.localStorage.clear();
    document.documentElement.dataset.theme = "light";
    document.documentElement.lang = "en";
    document.documentElement.dir = "ltr";
    const user = userEvent.setup();
    const view = renderPreferences();

    await user.selectOptions(screen.getByLabelText("Theme"), "dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(screen.getByLabelText("Language")).toHaveValue("ar");
    await user.selectOptions(screen.getByLabelText("Language"), "en");
    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.dir).toBe("ltr");
    expect(window.localStorage.getItem("upsolve:preferences")).toBeNull();
    expect(window.localStorage.getItem("language")).toBeNull();
    expect(document.cookie).not.toContain("language=en");

    view.unmount();

    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.documentElement.lang).toBe("ar");
    expect(document.documentElement.dir).toBe("rtl");
  });
});

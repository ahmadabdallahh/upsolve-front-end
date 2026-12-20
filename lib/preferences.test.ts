import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Preferences } from "@/lib/api/contracts";
import {
  applyPreferences,
  clearAccountPreferences,
  getRuntimePreferences,
  LOGOUT_EVENT_KEY,
  PREFERENCES_STORAGE_KEY,
  preferredLandingPath,
} from "./preferences";
import { formatDate } from "./utils";

const preferences: Preferences = {
  theme: "light",
  language: "ar",
  timezone: "America/New_York",
  dateFormat: "ymd",
  defaultLandingPage: "settings",
  tableDensity: "compact",
  defaultAnalysisStatus: "failed",
  notifications: {
    securityAlerts: true,
    analysisEmails: true,
    weeklySummary: true,
    productUpdates: true,
    mentions: true,
  },
};

describe("runtime preferences", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
    document.documentElement.lang = "en";
    document.documentElement.dir = "ltr";
    document.documentElement.dataset.theme = "dark";
    delete document.documentElement.dataset.tableDensity;
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("applies and stores theme, language, density, and landing preferences", () => {
    applyPreferences(preferences);

    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.documentElement.dataset.tableDensity).toBe("compact");
    expect(document.documentElement.lang).toBe("ar");
    expect(document.documentElement.dir).toBe("rtl");
    expect(window.localStorage.getItem(PREFERENCES_STORAGE_KEY)).toContain(
      '"defaultLandingPage":"settings"',
    );
    expect(getRuntimePreferences()?.defaultAnalysisStatus).toBe("failed");
    expect(preferredLandingPath()).toBe("/settings");
  });

  it("formats dates with the saved timezone and date format", () => {
    applyPreferences(preferences);

    expect(formatDate("2026-01-03T10:15:00.000Z", undefined, "en")).toMatch(/^2026-01-03, 5:15/);
    expect(formatDate("2026-01-03T10:15:00.000Z", { dateStyle: "medium" }, "en")).toBe(
      "2026-01-03",
    );
  });

  it("clears account-scoped localStorage and sessionStorage keys on logout", () => {
    window.localStorage.setItem("upsolve:analytics", "[]");
    window.localStorage.setItem("upsolve:feedback", "[]");
    window.localStorage.setItem("upsolve:first-analysis-started", "1");
    window.localStorage.setItem("upsolve:onboarding", "done");
    window.localStorage.setItem("upsolve:pending-handle", "tourist");
    window.localStorage.setItem(LOGOUT_EVENT_KEY, "123");
    window.localStorage.setItem("device-preference", "keep");
    window.sessionStorage.setItem("upsolve:pending-handle", "tourist");
    window.sessionStorage.setItem("upsolve:byok-toast:user-1", "1");

    clearAccountPreferences();

    expect(window.localStorage.getItem("upsolve:analytics")).toBeNull();
    expect(window.localStorage.getItem("upsolve:feedback")).toBeNull();
    expect(window.localStorage.getItem("upsolve:first-analysis-started")).toBeNull();
    expect(window.localStorage.getItem("upsolve:onboarding")).toBeNull();
    expect(window.localStorage.getItem("upsolve:pending-handle")).toBeNull();
    expect(window.localStorage.getItem(PREFERENCES_STORAGE_KEY)).toBeNull();
    expect(window.localStorage.getItem(LOGOUT_EVENT_KEY)).toBe("123");
    expect(window.localStorage.getItem("device-preference")).toBe("keep");
    expect(window.sessionStorage.getItem("upsolve:pending-handle")).toBeNull();
    expect(window.sessionStorage.getItem("upsolve:byok-toast:user-1")).toBeNull();
    window.sessionStorage.clear();
    window.localStorage.removeItem("device-preference");
  });
});

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Preferences } from "@/lib/api/contracts";
import {
  applyPreferences,
  getRuntimePreferences,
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
});

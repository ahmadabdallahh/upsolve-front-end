import { z } from "zod";
import type { Preferences } from "@/lib/api/contracts";
import { applyLanguage, LANGUAGE_STORAGE_KEY } from "@/lib/language";

export const PREFERENCES_STORAGE_KEY = "upsolve:preferences";
export const PREFERENCES_CHANGE_EVENT = "preferences-change";
export const LOGOUT_EVENT_KEY = "upsolve:logout";

const runtimePreferencesSchema = z.object({
  theme: z.enum(["system", "light", "dark"]).optional(),
  language: z.enum(["en", "ar"]).optional(),
  timezone: z.string().min(1).max(64).optional(),
  dateFormat: z.enum(["mdy", "dmy", "ymd"]).optional(),
  defaultLandingPage: z.enum(["dashboard", "settings"]).optional(),
  tableDensity: z.enum(["compact", "comfortable"]).optional(),
  defaultAnalysisStatus: z.enum(["all", "completed", "failed", "cancelled"]).optional(),
});

export type RuntimePreferences = Pick<
  Preferences,
  | "theme"
  | "language"
  | "timezone"
  | "dateFormat"
  | "defaultLandingPage"
  | "tableDensity"
  | "defaultAnalysisStatus"
>;

function validateTimeZone(value: string | undefined) {
  if (!value) return undefined;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value }).format();
    return value;
  } catch {
    return undefined;
  }
}

export function parseRuntimePreferences(raw: unknown): RuntimePreferences | null {
  const parsed = runtimePreferencesSchema.safeParse(raw);
  if (!parsed.success) return null;
  const data = parsed.data;
  const timezone = validateTimeZone(data.timezone);
  if (Object.keys(data).length === 0) return null;
  return {
    ...(data.theme ? { theme: data.theme } : {}),
    ...(data.language ? { language: data.language } : {}),
    ...(timezone ? { timezone } : {}),
    ...(data.dateFormat ? { dateFormat: data.dateFormat } : {}),
    ...(data.defaultLandingPage ? { defaultLandingPage: data.defaultLandingPage } : {}),
    ...(data.tableDensity ? { tableDensity: data.tableDensity } : {}),
    ...(data.defaultAnalysisStatus ? { defaultAnalysisStatus: data.defaultAnalysisStatus } : {}),
  } as RuntimePreferences;
}

export function getRuntimePreferences(): RuntimePreferences | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return null;
    return parseRuntimePreferences(JSON.parse(raw));
  } catch {
    return null;
  }
}

function storeRuntimePreferences(preferences: RuntimePreferences) {
  try {
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Storage can be blocked; preferences still apply in memory this render.
  }
}

function applyThemePreference(theme: Preferences["theme"]) {
  const root = document.documentElement;
  const resolved =
    theme === "system"
      ? window.matchMedia?.("(prefers-color-scheme: light)").matches
        ? "light"
        : "dark"
      : theme;
  root.dataset.theme = resolved;
  try {
    if (theme === "system") window.localStorage.removeItem("theme");
    else window.localStorage.setItem("theme", theme);
  } catch {
    // Theme still applies when storage is unavailable.
  }
}

export function applyPreferences(preferences: Preferences) {
  if (typeof window === "undefined") return;
  const runtime: RuntimePreferences = {
    theme: preferences.theme,
    language: preferences.language,
    timezone: preferences.timezone,
    dateFormat: preferences.dateFormat,
    defaultLandingPage: preferences.defaultLandingPage,
    tableDensity: preferences.tableDensity,
    defaultAnalysisStatus: preferences.defaultAnalysisStatus,
  };
  storeRuntimePreferences(runtime);
  applyThemePreference(runtime.theme);
  document.documentElement.dataset.tableDensity = runtime.tableDensity;
  const currentLang = document.documentElement.lang === "ar" ? "ar" : "en";
  if (currentLang !== runtime.language) applyLanguage(runtime.language);
  window.dispatchEvent(new Event(PREFERENCES_CHANGE_EVENT));
}

export function mergeStoredPreferences(partial: Partial<RuntimePreferences>) {
  if (typeof window === "undefined") return;
  const existing = getRuntimePreferences();
  if (existing) storeRuntimePreferences({ ...existing, ...partial });
}

const ACCOUNT_STORAGE_KEYS = [
  "upsolve:analytics",
  "upsolve:feedback",
  "upsolve:first-analysis-started",
  "upsolve:onboarding",
  "upsolve:pending-handle",
];

/** Account-scoped preferences are cleared on logout so shared browsers do not leak them. */
export function clearAccountPreferences() {
  if (typeof window === "undefined") return;
  try {
    for (let index = window.localStorage.length - 1; index >= 0; index -= 1) {
      const key = window.localStorage.key(index);
      if (key?.startsWith("upsolve:") && key !== LOGOUT_EVENT_KEY) {
        window.localStorage.removeItem(key);
      }
    }
    for (const key of ACCOUNT_STORAGE_KEYS) {
      window.sessionStorage.removeItem(key);
    }
    for (let index = window.sessionStorage.length - 1; index >= 0; index -= 1) {
      const key = window.sessionStorage.key(index);
      if (key?.startsWith("upsolve:")) window.sessionStorage.removeItem(key);
    }
    window.localStorage.removeItem("theme");
    window.localStorage.removeItem(LANGUAGE_STORAGE_KEY);
    document.cookie = `${LANGUAGE_STORAGE_KEY}=; path=/; max-age=0; SameSite=Lax`;
  } catch {
    // Storage/cookies can be unavailable.
  }
  window.dispatchEvent(new Event(PREFERENCES_CHANGE_EVENT));
}

export function preferredLandingPath(): "/dashboard" | "/settings" {
  return getRuntimePreferences()?.defaultLandingPage === "settings" ? "/settings" : "/dashboard";
}

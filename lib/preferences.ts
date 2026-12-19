import type { Preferences } from "@/lib/api/contracts";
import { applyLanguage } from "@/lib/language";

export const PREFERENCES_STORAGE_KEY = "upsolve:preferences";
export const PREFERENCES_CHANGE_EVENT = "preferences-change";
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

export function getRuntimePreferences(): RuntimePreferences | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as RuntimePreferences) : null;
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
  const resolved = theme === "system"
    ? (window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark")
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

export function preferredLandingPath(): "/dashboard" | "/settings" {
  return getRuntimePreferences()?.defaultLandingPage === "settings" ? "/settings" : "/dashboard";
}

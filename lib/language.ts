export type Language = "en" | "ar";

export const LANGUAGE_STORAGE_KEY = "language";
export const LANGUAGE_CHANGE_EVENT = "language-change";

export function currentLanguage(): Language {
  return document.documentElement.lang === "ar" ? "ar" : "en";
}

export function subscribeLanguage(callback: () => void) {
  window.addEventListener(LANGUAGE_CHANGE_EVENT, callback);
  return () => window.removeEventListener(LANGUAGE_CHANGE_EVENT, callback);
}

export function languageCookie(language: Language, secure: boolean): string {
  return `${LANGUAGE_STORAGE_KEY}=${language}; path=/; max-age=31536000; SameSite=Lax${secure ? "; Secure" : ""}`;
}

export function applyLanguage(language: Language) {
  const root = document.documentElement;
  root.lang = language;
  root.dir = language === "ar" ? "rtl" : "ltr";
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Language still applies when storage is unavailable.
  }
  document.cookie = languageCookie(language, window.location.protocol === "https:");
  window.dispatchEvent(new Event(LANGUAGE_CHANGE_EVENT));
}

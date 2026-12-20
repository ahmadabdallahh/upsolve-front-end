"use client";

import { QueryClientContext } from "@tanstack/react-query";
import { Moon, Sun } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { useContext, useSyncExternalStore } from "react";
import { updatePreferences } from "@/features/account-settings/api";
import { queryKeys } from "@/lib/api/query-keys";
import { mergeStoredPreferences } from "@/lib/preferences";

type Theme = "dark" | "light";

const THEME_EVENT = "upsolve:theme-change";

function currentTheme(): Theme {
  return typeof document !== "undefined" && document.documentElement.dataset.theme === "light"
    ? "light"
    : "dark";
}

function subscribeTheme(callback: () => void) {
  window.addEventListener(THEME_EVENT, callback);
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => {
    window.removeEventListener(THEME_EVENT, callback);
    observer.disconnect();
  };
}

export function ThemeToggle() {
  const t = useTranslations("ThemeToggle");
  const queryClient = useContext(QueryClientContext);
  const theme = useSyncExternalStore(subscribeTheme, currentTheme, () => "dark");

  function toggleTheme() {
    const root = document.documentElement;
    const next = currentTheme() === "light" ? "dark" : "light";
    root.dataset.theme = next;
    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((meta) => meta.setAttribute("content", next === "light" ? "#f2f0ea" : "#101010"));
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Theme still applies when storage is unavailable.
    }
    mergeStoredPreferences({ theme: next });
    window.dispatchEvent(new Event(THEME_EVENT));
    if (queryClient?.getQueryData(queryKeys.session)) {
      void updatePreferences({ theme: next })
        .then(({ preferences }) => queryClient.setQueryData(queryKeys.preferences, { preferences }))
        .catch(() => undefined);
    }
  }

  const stateLabel = theme === "light" ? t("lightTheme") : t("darkTheme");
  const actionLabel = theme === "light" ? t("switchToDark") : t("switchToLight");
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="inline-flex size-[46px] min-h-control min-w-control items-center justify-center border border-[var(--line-2)] bg-[var(--surface)] text-[var(--text)] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-[var(--accent)] hover:text-[var(--accent)] hover:shadow-card-sm active:translate-0 active:shadow-none"
      aria-label={stateLabel}
      title={actionLabel}
      aria-pressed={theme === "light"}
    >
      {theme === "light" ? (
        <Sun size={17} weight="light" aria-hidden />
      ) : (
        <Moon size={17} weight="light" aria-hidden />
      )}
    </button>
  );
}

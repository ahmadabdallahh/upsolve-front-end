"use client";

import { QueryClientContext } from "@tanstack/react-query";
import { Moon, Sun } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { useContext } from "react";
import { updatePreferences } from "@/features/account-settings/api";
import { queryKeys } from "@/lib/api/query-keys";
import { mergeStoredPreferences } from "@/lib/preferences";

export function ThemeToggle() {
  const t = useTranslations("ThemeToggle");
  const queryClient = useContext(QueryClientContext);

  function toggleTheme() {
    const root = document.documentElement;
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Theme still applies when storage is unavailable.
    }
    mergeStoredPreferences({ theme: next });
    if (queryClient?.getQueryData(queryKeys.session)) {
      void updatePreferences({ theme: next })
        .then(({ preferences }) => queryClient.setQueryData(queryKeys.preferences, { preferences }))
        .catch(() => undefined);
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="inline-flex size-[46px] items-center justify-center border border-[var(--line-2)] bg-[var(--surface)] text-[var(--text)] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-[var(--accent)] hover:text-[var(--accent)] hover:shadow-[4px_4px_0_var(--shadow-color)] active:translate-0 active:shadow-none"
      aria-label={t("switchTheme")}
    >
      <Moon className="theme-icon-dark" size={17} weight="light" aria-hidden />
      <Sun className="theme-icon-light" size={17} weight="light" aria-hidden />
    </button>
  );
}

"use client";

import { QueryClientContext } from "@tanstack/react-query";
import { Moon, Sun } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { useContext, useState } from "react";
import { updatePreferences } from "@/features/account-settings/api";
import { queryKeys } from "@/lib/api/query-keys";
import { mergeStoredPreferences } from "@/lib/preferences";

export function ThemeToggle() {
  const t = useTranslations("ThemeToggle");
  const queryClient = useContext(QueryClientContext);
  const [theme, setTheme] = useState<"dark" | "light">(() =>
    typeof document !== "undefined" && document.documentElement.dataset.theme === "light"
      ? "light"
      : "dark",
  );

  function toggleTheme() {
    const root = document.documentElement;
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = next;
    setTheme(next);
    document
      .getElementById("theme-color")
      ?.setAttribute("content", next === "light" ? "#f2f0ea" : "#101010");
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

  const label = theme === "light" ? t("switchToDark") : t("switchToLight");
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="inline-flex size-[46px] min-h-control min-w-control items-center justify-center border border-[var(--line-2)] bg-[var(--surface)] text-[var(--text)] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-[var(--accent)] hover:text-[var(--accent)] hover:shadow-card-sm active:translate-0 active:shadow-none"
      aria-label={label}
      title={label}
      aria-pressed={theme === "light"}
    >
      <Moon className="theme-icon-dark" size={17} weight="light" aria-hidden />
      <Sun className="theme-icon-light" size={17} weight="light" aria-hidden />
    </button>
  );
}

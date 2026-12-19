"use client";

import { QueryClientContext } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useContext, useSyncExternalStore } from "react";
import { updatePreferences } from "@/features/account-settings/api";
import { queryKeys } from "@/lib/api/query-keys";
import { applyLanguage, currentLanguage, subscribeLanguage, type Language } from "@/lib/language";
import { mergeStoredPreferences } from "@/lib/preferences";

export function LanguageToggle() {
  const t = useTranslations("LanguageToggle");
  const router = useRouter();
  const initialLocale = useLocale() as Language;
  const language = useSyncExternalStore(subscribeLanguage, currentLanguage, () => initialLocale);
  const queryClient = useContext(QueryClientContext);
  const target: Language = language === "en" ? "ar" : "en";
  const visible = target === "ar" ? "عربي" : "EN";

  function toggleLanguage() {
    applyLanguage(target);
    mergeStoredPreferences({ language: target });
    if (queryClient?.getQueryData(queryKeys.session)) {
      void updatePreferences({ language: target })
        .then(({ preferences }) => queryClient.setQueryData(queryKeys.preferences, { preferences }))
        .catch(() => undefined);
    }
    router.refresh();
  }

  const label = language === "en" ? t("switchToArabic") : t("switchToEnglish");
  return (
    <button
      type="button"
      onClick={toggleLanguage}
      lang={target === "ar" ? "ar" : "en"}
      className="inline-flex size-[46px] min-h-control min-w-control items-center justify-center border border-[var(--line-2)] bg-[var(--surface)] font-mono text-label font-semibold uppercase tracking-label text-[var(--text)] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-[var(--accent)] hover:text-[var(--accent)] hover:shadow-card-sm active:translate-0 active:shadow-none"
      aria-label={label}
      title={label}
      aria-pressed={language === "ar"}
    >
      {visible}
    </button>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { applyLanguage, currentLanguage, subscribeLanguage, type Language } from "@/lib/language";

export function LanguageToggle() {
  const t = useTranslations("LanguageToggle");
  const router = useRouter();
  const initialLocale = useLocale() as Language;
  const language = useSyncExternalStore(subscribeLanguage, currentLanguage, () => initialLocale);
  const visible = language === "en" ? "EN" : "AR";

  function toggleLanguage() {
    applyLanguage(language === "en" ? "ar" : "en");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      className="inline-flex size-[46px] items-center justify-center border border-[var(--line-2)] bg-[var(--surface)] font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text)] transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-[var(--accent)] hover:text-[var(--accent)] hover:shadow-[4px_4px_0_var(--shadow-color)] active:translate-0 active:shadow-none"
      aria-label={`${visible} — ${language === "en" ? t("switchToArabic") : t("switchToEnglish")}`}
    >
      {visible}
    </button>
  );
}

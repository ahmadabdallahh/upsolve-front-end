"use client";

import { useSyncExternalStore } from "react";
import { NextIntlClientProvider } from "next-intl";
import { currentLanguage, subscribeLanguage, type Language } from "@/lib/language";
import en from "@/messages/en.json";
import ar from "@/messages/ar.json";

const messages: Record<Language, typeof en> = { en, ar };

export function I18nProvider({
  children,
  initialLocale = "en",
}: {
  children: React.ReactNode;
  initialLocale?: Language;
}) {
  const locale = useSyncExternalStore<Language>(subscribeLanguage, currentLanguage, () => initialLocale);

  return (
    <NextIntlClientProvider locale={locale} messages={messages[locale]} timeZone="UTC">
      {children}
    </NextIntlClientProvider>
  );
}

"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { NextIntlClientProvider } from "next-intl";

export type Messages = typeof import("@/messages/en.json");
import { currentLanguage, subscribeLanguage, type Language } from "@/lib/language";
import { getRuntimePreferences, PREFERENCES_CHANGE_EVENT } from "@/lib/preferences";

const loaders: Record<Language, () => Promise<{ default: Messages }>> = {
  en: () => import("@/messages/en.json"),
  ar: () => import("@/messages/ar.json"),
};

function currentTimeZone() {
  return getRuntimePreferences()?.timezone ?? "UTC";
}

export function I18nProvider({
  children,
  initialLocale = "en",
  initialMessages,
  initialComplete = true,
}: {
  children: React.ReactNode;
  initialLocale?: Language;
  initialMessages: Messages;
  /** False when the server sent a route-scoped catalog; the full catalog loads after hydration. */
  initialComplete?: boolean;
}) {
  const locale = useSyncExternalStore<Language>(
    subscribeLanguage,
    currentLanguage,
    () => initialLocale,
  );
  const [catalog, setCatalog] = useState<{
    locale: Language;
    messages: Messages;
    complete: boolean;
  }>({ locale: initialLocale, messages: initialMessages, complete: initialComplete });
  const [timeZone, setTimeZone] = useState<string>("UTC");

  useEffect(() => {
    if (catalog.locale === locale && catalog.complete) return;
    let cancelled = false;
    void loaders[locale]().then((module) => {
      if (cancelled) return;
      setCatalog({ locale, messages: module.default, complete: true });
    });
    return () => {
      cancelled = true;
    };
  }, [catalog.complete, catalog.locale, locale]);

  useEffect(() => {
    const sync = () => setTimeZone(currentTimeZone());
    window.addEventListener(PREFERENCES_CHANGE_EVENT, sync);
    return () => window.removeEventListener(PREFERENCES_CHANGE_EVENT, sync);
  }, []);

  return (
    <NextIntlClientProvider
      locale={catalog.locale}
      messages={catalog.messages as never}
      timeZone={timeZone}
    >
      {children}
    </NextIntlClientProvider>
  );
}

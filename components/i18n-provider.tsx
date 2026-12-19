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
}: {
  children: React.ReactNode;
  initialLocale?: Language;
  initialMessages: Messages;
}) {
  const locale = useSyncExternalStore<Language>(
    subscribeLanguage,
    currentLanguage,
    () => initialLocale,
  );
  const [messages, setMessages] = useState<Messages>(initialMessages);
  const [timeZone, setTimeZone] = useState<string>("UTC");
  const loadedLocale = messages === initialMessages ? initialLocale : locale;
  const [loadedFor, setLoadedFor] = useState<Language>(initialLocale);

  useEffect(() => {
    if (locale === loadedFor) return;
    let cancelled = false;
    void loaders[locale]().then((module) => {
      if (cancelled) return;
      setMessages(module.default);
      setLoadedFor(locale);
    });
    return () => {
      cancelled = true;
    };
  }, [initialLocale, initialMessages, loadedFor, locale, messages]);

  useEffect(() => {
    const sync = () => setTimeZone(currentTimeZone());
    window.addEventListener(PREFERENCES_CHANGE_EVENT, sync);
    return () => window.removeEventListener(PREFERENCES_CHANGE_EVENT, sync);
  }, []);

  // Fall back to the last loaded catalog while a lazy locale chunk downloads.
  const activeMessages = loadedLocale === locale ? messages : messages;

  return (
    <NextIntlClientProvider locale={locale} messages={activeMessages as never} timeZone={timeZone}>
      {children}
    </NextIntlClientProvider>
  );
}

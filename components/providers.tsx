"use client";

import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Toaster, toast } from "sonner";
import { ApiError, resetCsrfToken } from "@/lib/api/client";
import { I18nProvider, type Messages } from "@/components/i18n-provider";
import type { Language } from "@/lib/language";
import { clearAccountPreferences, LOGOUT_EVENT_KEY } from "@/lib/preferences";
import { currentPathWithSearch, loginPath } from "@/lib/return-to";
import { SessionPreferencesSync } from "@/components/session-preferences-sync";

let clientRedirecting = false;
type LogoutReason = "manual" | "expired";

function parseLogoutReason(raw: unknown): LogoutReason {
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw) as { reason?: unknown };
      if (parsed?.reason === "manual") return "manual";
    } catch {
      // Legacy timestamp values are treated as expiry broadcasts.
    }
  }
  if (raw && typeof raw === "object" && "reason" in raw) {
    const reason = (raw as { reason?: unknown }).reason;
    if (reason === "manual") return "manual";
  }
  return "expired";
}

function broadcastLogout(reason: LogoutReason = "manual") {
  const payload = JSON.stringify({ at: Date.now(), reason });
  try {
    window.localStorage.setItem(LOGOUT_EVENT_KEY, payload);
  } catch {
    // Storage can be blocked.
  }
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel("upsolve-auth");
      channel.postMessage({ type: "logout", reason });
      channel.close();
    }
  } catch {
    // BroadcastChannel is optional.
  }
}

export function Providers({
  children,
  initialLocale = "en",
  initialMessages,
  initialComplete = true,
}: {
  children: React.ReactNode;
  initialLocale?: Language;
  initialMessages: Messages;
  initialComplete?: boolean;
}) {
  const router = useRouter();
  const [offline, setOffline] = useState(false);
  const [queryClient] = useState(() => {
    const client: QueryClient = new QueryClient({
      queryCache: new QueryCache({
        onError(error, query) {
          if (!(error instanceof ApiError) || error.status !== 401) return;
          const isSessionQuery = Array.isArray(query.queryKey) && query.queryKey[0] === "auth";
          if (isSessionQuery) return;
          if (clientRedirecting) return;
          clientRedirecting = true;
          resetCsrfToken();
          clearAccountPreferences();
          client.removeQueries();
          broadcastLogout("expired");
          const here = currentPathWithSearch();
          if (!here.startsWith("/login")) {
            router.replace(loginPath(here, "expired"));
          }
          window.setTimeout(() => {
            clientRedirecting = false;
          }, 1000);
        },
      }),
      defaultOptions: {
        queries: {
          staleTime: 30_000,
          refetchOnWindowFocus: false,
          retry(failureCount, error) {
            if (error instanceof ApiError && error.status >= 400 && error.status < 500)
              return false;
            return failureCount < 2;
          },
        },
        mutations: { retry: false },
      },
    });
    return client;
  });

  useEffect(() => {
    const syncLogout = (rawReason: unknown) => {
      const reason = parseLogoutReason(rawReason);
      resetCsrfToken();
      clearAccountPreferences();
      queryClient.clear();
      if (reason === "manual") {
        if (window.location.pathname !== "/" && window.location.pathname !== "/login") {
          router.replace("/");
        }
        return;
      }
      if (window.location.pathname !== "/" && window.location.pathname !== "/login") {
        router.replace(loginPath(currentPathWithSearch(), "expired"));
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === LOGOUT_EVENT_KEY && event.newValue) syncLogout(event.newValue);
    };
    let channel: BroadcastChannel | undefined;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel("upsolve-auth");
        channel.onmessage = (event) => {
          if (typeof event.data === "string" && event.data === "logout") {
            syncLogout({ reason: "expired" });
          } else if (event.data?.type === "logout") {
            syncLogout(event.data);
          }
        };
      }
    } catch {
      // BroadcastChannel is optional.
    }
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      channel?.close();
    };
  }, [queryClient, router]);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <SessionPreferencesSync />
      <I18nProvider
        initialLocale={initialLocale}
        initialMessages={initialMessages}
        initialComplete={initialComplete}
      >
        {offline ? <OfflineBanner /> : null}
        {children}
      </I18nProvider>
      <Toaster
        closeButton
        position="bottom-right"
        duration={6000}
        toastOptions={{
          duration: 6000,
          style: {
            background: "var(--surface)",
            color: "var(--text)",
            border: "1px solid var(--line-2)",
            borderRadius: 0,
            boxShadow: "4px 4px 0 var(--accent)",
            fontFamily: "var(--font-bricolage), sans-serif",
          },
        }}
      />
    </QueryClientProvider>
  );
}

export { broadcastLogout, toast };

function OfflineBanner() {
  const t = useTranslations("Common");
  return (
    <p
      role="status"
      className="border-b border-[var(--warn)] bg-[var(--surface)] px-4 py-1 text-center font-mono text-label uppercase tracking-label text-[var(--warn)]"
    >
      {t("offlineBanner")}
    </p>
  );
}

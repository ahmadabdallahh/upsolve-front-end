"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Toaster } from "sonner";
import { ApiError } from "@/lib/api/client";
import { I18nProvider } from "@/components/i18n-provider";
import type { Language } from "@/lib/language";

export function Providers({ children, initialLocale = "en" }: { children: React.ReactNode; initialLocale?: Language }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry(failureCount, error) {
          if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
          return failureCount < 2;
        },
      },
      mutations: { retry: false },
    },
  }));

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider initialLocale={initialLocale}>{children}</I18nProvider>
      <Toaster
        closeButton
        position="top-center"
        toastOptions={{
          style: {
            background: "var(--surface)",
            color: "var(--text)",
            border: "1px solid var(--line-2)",
            borderRadius: 0,
            boxShadow: "4px 4px 0 var(--accent)",
          },
        }}
      />
    </QueryClientProvider>
  );
}

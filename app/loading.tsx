"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  const t = useTranslations("Common");
  return (
    <main
      id="main-content"
      className="mx-auto grid min-h-dvh w-full max-w-7xl content-start gap-6 px-5 py-12 sm:px-8"
      role="status"
      aria-label={t("loadingPage")}
    >
      <span className="sr-only">{t("loadingPage")}</span>
      <div className="grid gap-3">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-12 w-2/3" />
        <Skeleton className="h-5 w-1/2" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-56 w-full" />
    </main>
  );
}

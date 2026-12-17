"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse bg-[var(--elev)]", className)} aria-hidden />;
}

export function PageSkeleton({ label }: { label?: string }) {
  const t = useTranslations("Common");

  return (
    <main id="main-content" className="mx-auto grid w-full max-w-7xl gap-8 px-5 py-12 sm:px-8" role="status" aria-label={label ?? t("loadingPage")}>
      <div className="grid gap-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-12 w-2/3" />
        <Skeleton className="h-5 w-1/2" />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-36" />
        <Skeleton className="h-36" />
        <Skeleton className="h-36" />
      </div>
      <Skeleton className="h-72" />
    </main>
  );
}

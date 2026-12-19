"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, type ReactNode } from "react";
import { ErrorState } from "@/components/ui/state-panel";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "@/lib/utils";
import { applyPreferences } from "@/lib/preferences";
import { currentPathWithSearch, loginPath } from "@/lib/return-to";
import { usePreferencesQuery } from "@/features/account-settings/hooks";
import { useSessionQuery } from "../hooks";

export function RequireAuth({ children }: { children: ReactNode }) {
  const t = useTranslations("Auth.requireAuth");
  const router = useRouter();
  const { data: user, isPending, isError, error, refetch, isFetching } = useSessionQuery();
  const { data: preferences } = usePreferencesQuery(Boolean(user));

  useEffect(() => {
    if (preferences) applyPreferences(preferences.preferences);
  }, [preferences]);

  useEffect(() => {
    if (isError && error instanceof ApiError && error.status === 401) {
      router.replace(loginPath(currentPathWithSearch(), "required"));
      return;
    }
    if (user && !user.isVerified) {
      const params = new URLSearchParams({ email: user.email, next: currentPathWithSearch() });
      router.replace(`/verify-email?${params.toString()}`);
    }
  }, [error, isError, router, user]);

  if (isPending) return <PageSkeleton />;
  if (isError) {
    if (error instanceof ApiError && error.status === 401) {
      return <PageSkeleton label={t("redirectingLogin")} />;
    }
    return (
      <main id="main-content" className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8">
        <ErrorState
          title={t("couldNotVerify")}
          description={errorMessage(error, t("pleaseTryAgain"))}
          onRetry={() => void refetch()}
          pending={isFetching}
        />
      </main>
    );
  }
  if (!user) return <PageSkeleton />;
  if (!user.isVerified) return <PageSkeleton label={t("redirectingVerify")} />;
  return <>{children}</>;
}

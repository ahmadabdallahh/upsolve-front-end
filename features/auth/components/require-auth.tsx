"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ErrorState } from "@/components/ui/state-panel";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import { useSessionQuery } from "../hooks";

export function RequireAuth({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data: user, isPending, isError, error, refetch, isFetching } = useSessionQuery();

  useEffect(() => {
    if (isError && error instanceof ApiError && error.status === 401) {
      router.replace("/login");
      return;
    }
    if (user && !user.isVerified) {
      router.replace(`/verify-email?email=${encodeURIComponent(user.email)}`);
    }
  }, [error, isError, router, user]);

  if (isPending) return <PageSkeleton />;
  if (isError) {
    if (error instanceof ApiError && error.status === 401) {
      return <PageSkeleton label="Redirecting to login" />;
    }
    return (
      <main id="main-content" className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8">
        <ErrorState
          title="Could not verify your session"
          description={error instanceof Error ? error.message : "Please try again."}
          onRetry={() => void refetch()}
          pending={isFetching}
        />
      </main>
    );
  }
  if (!user) return <PageSkeleton />;
  if (!user.isVerified) return <PageSkeleton label="Redirecting to email verification" />;
  return <>{children}</>;
}

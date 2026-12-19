"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { WarningCircle } from "@phosphor-icons/react";
import { buttonStyles } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/state-panel";
import { useSessionQuery } from "@/features/auth/hooks";
import type { UserRole } from "@/lib/api/contracts";
import { roleHome } from "../helpers";
import { errorMessage } from "@/lib/utils";

export function ForbiddenPanel({
  role,
  homeHref,
  embedded = false,
}: {
  role?: UserRole;
  homeHref?: string;
  embedded?: boolean;
}) {
  const t = useTranslations("Rbac");
  const home = homeHref ?? roleHome(role);
  const homeKey =
    home === "/dashboard" || homeHref
      ? "backHomeUser"
      : role === "admin"
        ? "backHomeAdmin"
        : role === "coach"
          ? "backHomeCoach"
          : "backHomeUser";
  const TitleTag = embedded ? "h2" : "h1";
  const panel = (
    <div
      className="grid justify-items-start gap-4 border border-[var(--line-2)] bg-[var(--surface)] p-8 shadow-card"
      role="alert"
    >
      <WarningCircle size={32} weight="light" className="text-[var(--danger)]" aria-hidden />
      <p className="eyebrow flex items-center gap-2">
        <span className="inline-block size-2.5 bg-[var(--danger)]" aria-hidden />
        {t("forbiddenEyebrow")}
      </p>
      <TitleTag className="text-3xl font-extrabold uppercase leading-none tracking-[-0.04em] sm:text-4xl">
        {t("forbiddenTitle")}
      </TitleTag>
      <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">{t("forbiddenDescription")}</p>
      <Link href={home} className={buttonStyles({ variant: "primary" })}>
        {t(homeKey)}
      </Link>
    </div>
  );
  if (embedded) return panel;
  return (
    <main id="main-content" className="mx-auto grid w-full max-w-3xl gap-6 px-5 py-12 sm:px-8">
      {panel}
    </main>
  );
}

export function RoleGate({ role, children }: { role: UserRole; children: ReactNode }) {
  const tCommon = useTranslations("Common");
  const { data: user, isPending, isError, error, refetch, isFetching } = useSessionQuery();
  if (isPending) return <PageSkeleton />;
  if (isError) {
    return (
      <main id="main-content" className="mx-auto grid w-full max-w-3xl gap-6 px-5 py-12 sm:px-8">
        <ErrorState
          title={tCommon("couldNotLoadSection")}
          description={errorMessage(error, tCommon("pleaseTryAgain"))}
          onRetry={() => void refetch()}
          pending={isFetching}
        />
      </main>
    );
  }
  if (!user) return <PageSkeleton />;
  if ((user.role ?? "user") !== role) return <ForbiddenPanel role={user.role ?? "user"} />;
  return <>{children}</>;
}

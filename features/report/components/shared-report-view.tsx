"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { WarningCircle } from "@phosphor-icons/react";
import { Logo } from "@/components/logo";
import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonStyles } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/state-panel";
import { ApiError } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { errorMessage } from "@/lib/utils";
import { getSharedAnalysis } from "../api";
import { resolveReportState } from "../helpers";
import { ReportContent } from "./report-content";

function SharedNotFoundPanel() {
  const t = useTranslations("SharedReport");
  return (
    <main id="main-content" className="mx-auto grid w-full max-w-3xl gap-6 px-5 py-12 sm:px-8">
      <div
        className="grid justify-items-start gap-4 border border-[var(--line-2)] bg-[var(--surface)] p-8"
        role="alert"
      >
        <WarningCircle size={30} weight="light" className="text-[var(--accent)]" aria-hidden />
        <p className="eyebrow">{t("eyebrow")}</p>
        <h2 className="text-3xl font-extrabold uppercase leading-none tracking-[-0.04em] sm:text-4xl">
          {t("notFoundTitle")}
        </h2>
        <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">
          {t("notFoundDescription")}
        </p>
        <Link href="/" className={buttonStyles({ variant: "secondary" })}>
          {t("backHome")}
        </Link>
      </div>
    </main>
  );
}

export function SharedReportView({ token }: { token: string }) {
  const t = useTranslations("SharedReport");
  const tCommon = useTranslations("Common");
  const query = useQuery({
    queryKey: queryKeys.sharedReport(token),
    queryFn: ({ signal }) => getSharedAnalysis(token, signal),
    enabled: Boolean(token),
    retry: false,
  });
  const status = query.error instanceof ApiError ? query.error.status : undefined;
  const notFound = status === 404 || status === 422;
  const state = query.data ? resolveReportState(query.data) : { kind: "loading" as const };

  let content: React.ReactNode;
  if (query.isPending) {
    content = <PageSkeleton label={t("loading")} />;
  } else if (notFound) {
    content = <SharedNotFoundPanel />;
  } else if (query.isError) {
    content = (
      <main id="main-content" className="mx-auto grid w-full max-w-3xl gap-6 px-5 py-12 sm:px-8">
        <ErrorState
          title={t("loadError")}
          description={errorMessage(query.error, tCommon("somethingWentWrong"))}
          onRetry={() => void query.refetch()}
          pending={query.isFetching}
        />
      </main>
    );
  } else if (state.kind === "loading") {
    content = <PageSkeleton label={t("loading")} />;
  } else if (state.kind === "ready" && query.data) {
    content = <ReportContent analysis={query.data} report={state.report} headingLevel="h2" />;
  } else {
    content = <SharedNotFoundPanel />;
  }

  return (
    <div className="grid gap-0">
      <header className="border-b border-[var(--line-2)] bg-[var(--surface)]">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Logo />
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/" className={buttonStyles({ variant: "secondary", compact: true })}>
              {t("backHome")}
            </Link>
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
        <div className="mx-auto grid w-full max-w-7xl gap-3 px-5 py-7 sm:px-8 sm:py-9">
          <div className="flex flex-wrap items-center gap-3">
            <p className="eyebrow flex items-center gap-2">
              <span className="inline-block size-2.5 bg-[var(--accent)]" aria-hidden />
              {t("eyebrow")}
            </p>
            <p className="border border-[var(--line-2)] px-2 py-1 font-mono text-label-strong uppercase tracking-[0.12em] text-[var(--ok)]">
              {t("sharedBadge")}
            </p>
          </div>
          <h1 className="text-[clamp(28px,5vw,48px)] font-extrabold uppercase leading-[0.95] tracking-[-0.04em]">
            {t("title")}
          </h1>
          <div className="flex flex-wrap gap-2">
            <Link href="/signup" className={buttonStyles({ compact: true })}>
              {t("signupCta")}
            </Link>
            <Link href="/signup" className={buttonStyles({ variant: "secondary", compact: true })}>
              {t("analyzeCta")}
            </Link>
          </div>
          <p className="max-w-2xl text-sm leading-6 text-[var(--text-2)]">{t("description")}</p>
          <p className="max-w-2xl font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--muted)]">
            {t("privateNote")}
          </p>
        </div>
      </header>
      {content}
    </div>
  );
}

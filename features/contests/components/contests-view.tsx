"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/state-panel";
import { TextField } from "@/components/ui/text-field";
import { useValidationMessage } from "@/components/use-validation-message";
import { codeforcesHandleSchema } from "@/features/analysis/schemas";
import { useSessionQuery } from "@/features/auth/hooks";
import { LoadMore } from "@/features/rbac/components/load-more";
import { uniqueBy } from "@/features/rbac/helpers";
import { useContestsQuery, useSessionExpiredRedirect } from "../hooks";
import { ContestErrorState } from "./contest-error-state";
import { ContestSummaryTable } from "./contest-summary-table";

export function ContestsView({ handleParam }: { handleParam?: string }) {
  const t = useTranslations("Contests");
  const router = useRouter();
  const { data: user, isPending: sessionPending } = useSessionQuery();
  const normalizedParam = handleParam?.trim() || undefined;
  const savedHandle = user?.codeforcesHandle?.trim() || "";
  const defaultHandle = normalizedParam ?? savedHandle;
  const enabled = !sessionPending && Boolean(normalizedParam || savedHandle);
  const query = useContestsQuery(normalizedParam, enabled);
  const sessionExpired = useSessionExpiredRedirect(query.error);
  const contests = uniqueBy(
    (query.data?.pages ?? []).flatMap((page) => page.contests),
    (contest) => contest.contestId,
  );
  const resolvedHandle = query.data?.pages[0]?.handle ?? normalizedParam ?? savedHandle;

  function submitHandle(handle: string) {
    router.push(`/contests?handle=${encodeURIComponent(handle)}`);
  }

  function detailHref(contestId: number) {
    return normalizedParam
      ? `/contests/${contestId}?handle=${encodeURIComponent(normalizedParam)}`
      : `/contests/${contestId}`;
  }

  return (
    <main
      id="main-content"
      className="mx-auto grid w-full min-w-0 max-w-7xl gap-10 px-5 py-10 sm:px-8 sm:py-14"
    >
      <header className="grid gap-3">
        <p className="eyebrow flex items-center gap-2.5">
          <span className="size-2.5 bg-[var(--accent)]" aria-hidden />
          {t("eyebrow")}
        </p>
        <h1 className="display-title max-w-4xl">
          {t("titleBefore")}
          <span className="text-[var(--accent)]">{t("titleAccent")}</span>
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-[var(--text-2)] sm:text-base">
          {t("description")}
        </p>
      </header>

      <section
        aria-labelledby="contest-handle-heading"
        className="panel-elevated grid min-w-0 gap-5 p-5 sm:p-7"
      >
        <div className="grid gap-1">
          <p className="eyebrow">{t("handleForm.eyebrow")}</p>
          <h2
            id="contest-handle-heading"
            className="text-xl font-extrabold uppercase tracking-[-0.02em]"
          >
            {t("handleForm.title")}
          </h2>
        </div>
        <ContestHandleForm
          key={defaultHandle}
          defaultHandle={defaultHandle}
          override={Boolean(normalizedParam)}
          onSubmit={submitHandle}
        />
        {!sessionPending && !enabled ? (
          <p className="text-sm leading-6 text-[var(--text-2)]">{t("handleForm.noSavedHint")}</p>
        ) : null}
      </section>

      <section aria-labelledby="contests-results-heading" className="grid min-w-0 gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--line-2)] pb-4">
          <div className="grid gap-2">
            <p className="eyebrow">{t("results.eyebrow")}</p>
            <h2
              id="contests-results-heading"
              className="text-2xl font-extrabold uppercase leading-none tracking-[-0.03em] sm:text-3xl"
            >
              {t("results.title")}
            </h2>
          </div>
          {resolvedHandle ? (
            <p className="font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--muted)]">
              {t("results.handle", { handle: resolvedHandle })}
            </p>
          ) : null}
        </div>

        {!enabled && !sessionPending ? (
          <EmptyState
            title={t("results.noHandleTitle")}
            description={t("results.noHandleDescription")}
          />
        ) : query.isPending ? (
          <PageSkeleton label={t("results.loading")} embedded />
        ) : query.isError ? (
          sessionExpired ? (
            <PageSkeleton label={t("results.loading")} embedded />
          ) : (
            <ContestErrorState
              error={query.error}
              onRetry={() => void query.refetch()}
              pending={query.isFetching}
            />
          )
        ) : contests.length === 0 ? (
          <EmptyState title={t("results.emptyTitle")} description={t("results.emptyDescription")} />
        ) : (
          <>
            <ContestSummaryTable
              contests={contests}
              detailHref={(contest) => detailHref(contest.contestId)}
            />
            <LoadMore
              hasNextPage={query.hasNextPage}
              isFetchingNextPage={query.isFetchingNextPage}
              isFetchNextPageError={query.isFetchNextPageError}
              fetchNextPage={query.fetchNextPage}
            />
          </>
        )}
      </section>
    </main>
  );
}

function ContestHandleForm({
  defaultHandle,
  override,
  onSubmit,
}: {
  defaultHandle: string;
  override: boolean;
  onSubmit: (handle: string) => void;
}) {
  const t = useTranslations("Contests.handleForm");
  const router = useRouter();
  const translate = useValidationMessage();
  const [draftHandle, setDraftHandle] = useState(defaultHandle);
  const [handleError, setHandleError] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = codeforcesHandleSchema.safeParse(draftHandle);
    if (!parsed.success) {
      setHandleError(translate(parsed.error.issues[0]?.message) ?? t("invalid"));
      return;
    }
    setHandleError(null);
    onSubmit(parsed.data);
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="grid items-start gap-4 sm:grid-cols-[minmax(0,1fr)_auto]"
    >
      <TextField
        label={t("label")}
        placeholder={t("placeholder")}
        description={override ? t("overrideDescription") : t("description")}
        dir="ltr"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        value={draftHandle}
        error={handleError ?? undefined}
        onChange={(event) => setDraftHandle(event.target.value)}
      />
      <div className="flex flex-wrap gap-2 sm:pt-[25px]">
        <Button type="submit" className="w-full sm:w-auto">
          {t("submit")}
        </Button>
        {override ? (
          <Button type="button" variant="secondary" onClick={() => router.push("/contests")}>
            {t("useSaved")}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

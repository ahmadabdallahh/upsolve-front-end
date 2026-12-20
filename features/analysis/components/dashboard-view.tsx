"use client";

import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { ByokPrompt } from "@/features/ai/components/byok-prompt";
import { RunAiPicker } from "@/features/ai/components/run-ai-picker";
import { useAiSettingsQuery } from "@/features/ai/hooks";
import { validAiPreference } from "@/features/ai/helpers";
import { useSessionQuery } from "@/features/auth/hooks";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EMPTY_SCOPE_FORM, validateScopeForm } from "../selection";
import type { AnalysisAiSelection } from "../stream";
import { useAnalysisStream } from "../use-analysis-stream";
import { AnalysisHistory } from "./analysis-history";
import { AnalysisProgress } from "./analysis-progress";
import { AnalysisScopeFields } from "./analysis-scope";
import { HandleForm } from "./handle-form";
import { NextTrainingAction } from "./next-training-action";
import { OnboardingCard } from "./onboarding-card";
import { trackReturnVisit } from "@/lib/analytics";

const PENDING_HANDLE_KEY = "upsolve:pending-handle";

export function DashboardView() {
  const ai = useAiSettingsQuery();
  return (
    <DashboardContent
      aiSettings={ai.data}
      aiPending={ai.isPending}
      aiError={ai.isError}
      retryAi={() => void ai.refetch()}
    />
  );
}

function DashboardContent({
  aiSettings,
  aiPending,
  aiError,
  retryAi,
}: {
  aiSettings: Awaited<ReturnType<typeof useAiSettingsQuery>>["data"];
  aiPending: boolean;
  aiError: boolean;
  retryAi: () => void;
}) {
  const t = useTranslations("Analysis.dashboard");
  const tScope = useTranslations("Analysis.scope");
  const { data: user } = useSessionQuery();
  const { state, start, retry, reset, cancel, cancelling, cancelError, pollError } =
    useAnalysisStream();
  const [aiSelection, setAiSelection] = useState<AnalysisAiSelection | null>(null);
  const aiTouchedRef = useRef(false);
  const [scope, setScope] = useState(EMPTY_SCOPE_FORM);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const scopeValidation = useMemo(() => validateScopeForm(scope), [scope]);
  const isLocked = state.phase !== "idle";
  const aiSelectionInvalid = Boolean(aiSelection && !aiSelection.model);
  const showSpinner =
    state.phase === "connecting" || state.phase === "streaming" || state.phase === "disconnected";
  const savedHandle = user?.codeforcesHandle ?? "";
  const pendingHandle =
    typeof window !== "undefined" ? (window.sessionStorage.getItem(PENDING_HANDLE_KEY) ?? "") : "";
  const defaultHandle = savedHandle || pendingHandle;
  const disabledReason = !scopeValidation.valid
    ? t("fixScope")
    : aiSelectionInvalid
      ? t("fixAiSelection")
      : null;

  useEffect(() => {
    trackReturnVisit();
  }, []);

  useEffect(() => {
    if (aiTouchedRef.current || !aiSettings) return;
    setAiSelection((current) => {
      const next = validAiPreference(aiSettings);
      if (current?.provider === next?.provider && current?.model === next?.model) return current;
      return next;
    });
  }, [aiSettings]);

  const aiSummary = aiSelection
    ? `${aiSelection.provider} / ${aiSelection.model || "—"}`
    : t("serverDefaultSummary");
  const scopeSummary =
    scope.mode === "full"
      ? tScope("full")
      : scope.mode === "dateRange"
        ? scope.from && scope.to
          ? `${scope.from} → ${scope.to}`
          : tScope("dateRange")
        : scope.contestIds.trim()
          ? `${tScope("contestIds")}: ${scope.contestIds.trim()}`
          : tScope("contestIds");

  return (
    <main
      id="main-content"
      className="mx-auto grid w-full max-w-6xl gap-12 px-5 py-10 sm:px-8 sm:py-14"
    >
      <header className="grid gap-3">
        <p className="eyebrow flex items-center gap-2.5">
          <span className="size-2.5 bg-[var(--accent)]" aria-hidden />
          {t("eyebrow")}
        </p>
        <h1 className="display-title max-w-4xl">
          {t("titleBefore")}
          <span className="text-[var(--accent)]">{t("titleAccent")}</span>
          {t("titleAfter")}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-[var(--text-2)] sm:text-base">
          {t("description")}
        </p>
      </header>

      <OnboardingCard />

      {state.phase !== "idle" ? <ByokPrompt aiSettings={aiSettings} /> : null}

      <NextTrainingAction />

      <section
        aria-labelledby="new-analysis-heading"
        className="panel-elevated grid gap-6 p-5 sm:p-7"
      >
        <div className="grid gap-2">
          <p className="eyebrow">{t("newAnalysis")}</p>
          <h2
            id="new-analysis-heading"
            className="scroll-mt-24 text-xl font-extrabold uppercase tracking-[-0.02em] sm:text-2xl"
          >
            {t("handleHeading")}
          </h2>
        </div>

        <HandleForm
          defaultHandle={defaultHandle}
          savedHandle={savedHandle}
          disabled={isLocked}
          submitDisabled={aiSelectionInvalid || !scopeValidation.valid}
          disabledReason={disabledReason}
          pending={showSpinner}
          onStart={(handle) => start(handle, aiSelection, scopeValidation.selection)}
        />

        {aiPending ? (
          <div role="status" aria-label={t("loadingAi")} className="grid gap-2">
            <span className="sr-only">{t("loadingAi")}</span>
            <Skeleton className="h-10 w-full" />
          </div>
        ) : aiError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 border border-[var(--danger)] p-3 text-sm text-[var(--danger)]"
          >
            <span>{t("aiLoadError")}</span>
            <Button compact variant="secondary" onClick={retryAi}>
              {t("retry")}
            </Button>
          </div>
        ) : null}

        <details
          open={advancedOpen}
          onToggle={(event) => setAdvancedOpen(event.currentTarget.open)}
          className="grid gap-3 border border-[var(--line)] bg-[var(--surface)] p-4"
        >
          <summary className="cursor-pointer font-mono text-label-strong font-semibold uppercase tracking-label text-[var(--text-2)]">
            {t("advancedOptions")} · {aiSummary} · {scopeSummary}
          </summary>
          <div className="mt-4 grid gap-4">
            {!aiPending && !aiError ? (
              <RunAiPicker
                settings={aiSettings}
                selection={aiSelection}
                onChange={(next) => {
                  aiTouchedRef.current = true;
                  setAiSelection(next);
                }}
                disabled={isLocked}
                showQuota
              />
            ) : null}
            <AnalysisScopeFields
              value={scope}
              validation={scopeValidation}
              onChange={setScope}
              disabled={isLocked}
            />
          </div>
        </details>

        <AnalysisProgress
          state={state}
          pollError={pollError}
          onRetry={() => retry(aiSelection)}
          onReset={reset}
          onCancel={() => void cancel()}
          cancelling={cancelling}
          cancelError={cancelError}
        />
      </section>

      <AnalysisHistory />
    </main>
  );
}

"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn, formatDate } from "@/lib/utils";
import { aiQuotaDetailsSchema } from "@/lib/api/contracts";
import type { StreamState } from "../stream";
import type { AnalysisSectionName } from "@/lib/api/sse";

type ActivePhase = Exclude<StreamState["phase"], "idle">;

const STATUS_KEYS: Record<
  ActivePhase,
  "connecting" | "streaming" | "completed" | "failed" | "disconnected"
> = {
  connecting: "connecting",
  streaming: "streaming",
  completed: "completed",
  failed: "failed",
  disconnected: "disconnected",
};

const PHASE_BORDER: Record<ActivePhase, string> = {
  connecting: "border-[var(--line-2)]",
  streaming: "border-[var(--line-2)]",
  completed: "border-[var(--ok)]",
  failed: "border-[var(--danger)]",
  disconnected: "border-[var(--warn)]",
};

const PHASE_MARK: Record<ActivePhase, string> = {
  connecting: "bg-[var(--accent)] animate-pulse",
  streaming: "bg-[var(--accent)] animate-pulse",
  completed: "bg-[var(--ok)]",
  failed: "bg-[var(--danger)]",
  disconnected: "bg-[var(--warn)]",
};

interface AnalysisProgressProps {
  state: StreamState;
  pollError?: boolean;
  onRetry: () => void;
  onReset: () => void;
  onCancel?: () => void;
  cancelling?: boolean;
  cancelError?: boolean;
}

type ProgressKey =
  | "analysisStarted"
  | "analysisComplete"
  | "connectionLostShort"
  | "streamClosed"
  | "networkError"
  | "analysisCancelled"
  | "analysisFailed"
  | "pollTimeout";

const STAGE_MESSAGE_KEYS: Record<string, ProgressKey> = {
  "Analysis started": "analysisStarted",
  "Analysis complete": "analysisComplete",
  "Connection lost — analysis continues": "connectionLostShort",
};

const ERROR_MESSAGE_KEYS: Record<string, ProgressKey> = {
  STREAM_CLOSED: "streamClosed",
  NETWORK_ERROR: "networkError",
  ANALYSIS_CANCELLED: "analysisCancelled",
  ANALYSIS_FAILED: "analysisFailed",
  POLL_TIMEOUT: "pollTimeout",
};

const STAGE_KEYS = new Set([
  "fetching_codeforces",
  "normalizing",
  "calculating_metrics",
  "ai_section_started",
  "ai_section_completed",
  "validating_report",
  "persisting",
]);

const SECTION_KEYS: Record<AnalysisSectionName, string> = {
  performance: "sections.performance",
  topics: "sections.topics",
  difficulty: "sections.difficulty",
  consistency: "sections.consistency",
  recommendations: "sections.recommendations",
};

const ERROR_KEYS = new Set([
  "AI_INVALID_OUTPUT",
  "AI_RATE_LIMITED",
  "AI_BUDGET_EXCEEDED",
  "AI_USER_BUDGET_EXCEEDED",
  "AI_CONFIGURATION_ERROR",
  "AI_KEY_INVALID",
  "AI_MODEL_INVALID",
  "CODEFORCES_HANDLE_REQUIRED",
  "CODEFORCES_INVALID_HANDLE",
  "CODEFORCES_PROFILE_NOT_FOUND",
  "CODEFORCES_HISTORY_LIMIT_EXCEEDED",
  "CODEFORCES_BUSY",
  "CODEFORCES_TIMEOUT",
  "CONFLICTING_SUBMISSION_ID",
  "CODEFORCES_UNAVAILABLE",
  "CODEFORCES_HTTP_ERROR",
  "CODEFORCES_INVALID_RESPONSE",
  "CODEFORCES_RESPONSE_TOO_LARGE",
  "DATABASE_ERROR",
  "INTERNAL_ERROR",
  "RATE_LIMITED",
  "VALIDATION_ERROR",
  "FORBIDDEN",
  "NOT_FOUND",
  "IDEMPOTENCY_CONFLICT",
  "ANALYSIS_NOT_RETRYABLE",
  "ANALYSIS_NOT_ACTIVE",
  "ANALYSIS_NOT_COMPLETED",
  "ANALYSIS_IN_PROGRESS",
  "ANALYSIS_SELECTION_EMPTY",
  "BAD_REQUEST",
  "HTTP_ERROR",
  "INVALID_RESPONSE",
  "TIMEOUT",
  "CSRF_INVALID",
]);

export function AnalysisProgress({
  state,
  pollError = false,
  onRetry,
  onReset,
  onCancel,
  cancelling = false,
  cancelError = false,
}: AnalysisProgressProps) {
  const t = useTranslations("Analysis.progress");
  const [clock, setClock] = useState<{ phase: StreamState["phase"]; seconds: number }>({
    phase: "idle",
    seconds: 0,
  });
  const phase = state.phase;

  useEffect(() => {
    if (phase === "idle" || phase === "completed" || phase === "failed") return;
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setClock({ phase, seconds: Math.floor((Date.now() - startedAt) / 1000) });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);
  const elapsedSeconds = clock.phase === phase ? clock.seconds : 0;

  if (phase === "idle") return null;

  const showProgress = phase !== "failed";
  const rawStage = state.stageMessage;
  const stageKey = rawStage ? STAGE_MESSAGE_KEYS[rawStage] : undefined;
  const localizedStage =
    state.stage && STAGE_KEYS.has(state.stage) ? t(`stages.${state.stage}`) : null;
  const stageLabel = localizedStage ?? t("stages.unknown");
  const stageMessage = localizedStage ?? (stageKey ? t(stageKey) : null);
  const statusMessage =
    phase === "connecting"
      ? t("connectingMessage")
      : phase === "completed"
        ? t("completeMessage")
        : (stageMessage ?? t("workingFallback"));
  const errorCode = state.error?.code ?? "";
  const quota =
    errorCode === "AI_USER_BUDGET_EXCEEDED"
      ? aiQuotaDetailsSchema.safeParse(state.error?.details)
      : null;
  const errorKey = ERROR_MESSAGE_KEYS[errorCode];
  const errorText = quota?.success
    ? t("quotaExceeded", {
        limit: quota.data.limit,
        used: quota.data.used,
        remaining: quota.data.remaining,
        reset: formatDate(quota.data.resetAt, { dateStyle: "medium", timeStyle: "short" }),
        byok: quota.data.byokEndpoint,
      })
    : errorKey
      ? t(errorKey)
      : ERROR_KEYS.has(errorCode)
        ? t(`errors.${errorCode}`)
        : t("analysisFailed");

  return (
    <section
      aria-label={t("ariaLabel")}
      className={cn("grid gap-4 border bg-[var(--surface)] p-5 sm:p-6", PHASE_BORDER[phase])}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="eyebrow flex items-center gap-2.5">
          <span className={cn("size-2.5", PHASE_MARK[phase])} aria-hidden />
          {t(STATUS_KEYS[phase])}
        </p>
        <div className="flex items-center gap-3">
          {showProgress ? (
            <>
              <span className="font-mono text-label text-[var(--muted)]">
                {t("elapsed", { seconds: elapsedSeconds })}
              </span>
              <span className="mono-number font-mono text-xs text-[var(--text-2)]">
                {state.progress}%
              </span>
            </>
          ) : null}
        </div>
      </div>

      {showProgress ? (
        <p className="text-xs leading-5 text-[var(--muted)]">{t("timeExpectation")}</p>
      ) : null}

      {showProgress ? (
        <div
          className="h-2.5 w-full border border-[var(--line)] bg-[var(--bg)]"
          role="progressbar"
          aria-label={t("ariaLabel")}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={state.progress}
        >
          <div
            className="h-full bg-[var(--accent)] transition-[width] duration-300"
            style={{ width: `${state.progress}%` }}
          />
        </div>
      ) : null}

      {phase === "failed" && state.error ? (
        <div role="alert" className="grid gap-2 border border-[var(--danger)] bg-[var(--bg)] p-4">
          <p className="font-mono text-label-strong font-semibold uppercase tracking-[0.12em] text-[var(--danger)]">
            {t("errorHeading")}
          </p>
          <p
            dir="auto"
            className="min-w-0 break-words text-sm leading-6 text-[var(--text)] [overflow-wrap:anywhere]"
          >
            {errorText}
          </p>
          <details className="text-xs text-[var(--muted)]">
            <summary className="cursor-pointer font-mono uppercase tracking-[0.08em]">
              {t("technicalDetails")}
            </summary>
            <div dir="ltr" className="mt-1 grid gap-1 break-all font-mono">
              <code>{state.error.code}</code>
              {state.error.message ? <span>{state.error.message}</span> : null}
            </div>
          </details>
        </div>
      ) : phase === "disconnected" ? (
        <div role="status" aria-live="polite" className="grid gap-1.5">
          <p className="text-sm font-semibold text-[var(--text)]">{t("connectionLostTitle")}</p>
          <p className="text-sm leading-6 text-[var(--text-2)]">
            {pollError ? t("statusCheckFailed") : t("storedStatus")}
          </p>
        </div>
      ) : (
        <div role="status" aria-live="polite" className="grid gap-1.5">
          <p className="text-sm leading-6 text-[var(--text-2)]">{statusMessage}</p>
          {state.stage ? (
            <p className="font-mono text-label uppercase tracking-label text-[var(--muted)]">
              {t("stage", { stage: stageLabel })}
            </p>
          ) : null}
        </div>
      )}

      {state.sections.length > 0 ? (
        <div className="grid min-w-0 gap-2">
          <h3 className="eyebrow">{t("liveSummaries")}</h3>
          <ul className="grid min-w-0 gap-2">
            {state.sections.map((item) => (
              <li
                key={item.section}
                className="min-w-0 border border-[var(--line)] bg-[var(--bg)] p-3"
              >
                <p className="font-mono text-label-strong font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
                  {t(SECTION_KEYS[item.section])}
                </p>
                <p
                  dir="auto"
                  className="mt-1.5 min-w-0 break-words text-sm leading-6 text-[var(--text-2)] [overflow-wrap:anywhere]"
                >
                  {item.summary}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {cancelError ? (
        <p
          role="alert"
          className="border border-[var(--danger)] bg-[var(--bg)] p-3 text-sm text-[var(--danger)]"
        >
          {t("cancelError")}
        </p>
      ) : null}

      {state.analysisId &&
      onCancel &&
      (phase === "connecting" || phase === "streaming" || phase === "disconnected") ? (
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            pending={cancelling}
            pendingLabel={t("cancelling")}
            onClick={onCancel}
          >
            {t("cancelAnalysis")}
          </Button>
        </div>
      ) : null}

      {phase === "disconnected" ? (
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={onRetry}>
            {t("checkStatus")}
          </Button>
          <Button variant="ghost" onClick={onReset}>
            {t("startNew")}
          </Button>
        </div>
      ) : null}

      {phase === "failed" ? (
        <div className="grid gap-2">
          <div className="flex flex-wrap gap-3">
            {state.error?.retryable ? (
              <Button onClick={onRetry} className="min-w-36">
                {t("retryAnalysis")}
              </Button>
            ) : null}
            <Button variant="secondary" onClick={onReset}>
              {t("startNew")}
            </Button>
          </div>
          {state.analysisId ? (
            <p className="text-xs text-[var(--muted)]">{t("retryHint")}</p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

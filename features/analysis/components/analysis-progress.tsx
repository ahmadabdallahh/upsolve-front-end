"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { StreamState } from "../stream";
import type { AnalysisSectionName } from "@/lib/api/sse";

type ActivePhase = Exclude<StreamState["phase"], "idle">;

const STATUS_KEYS: Record<ActivePhase, "connecting" | "streaming" | "completed" | "failed" | "disconnected"> = {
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
  "AI_PROVIDER_ERROR",
  "AI_UNAVAILABLE",
  "AI_RATE_LIMITED",
  "AI_TIMEOUT",
  "AI_BUDGET_EXCEEDED",
  "AI_CONFIGURATION_ERROR",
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
  "AUTH_REQUIRED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "IDEMPOTENCY_CONFLICT",
  "ANALYSIS_NOT_RETRYABLE",
  "ANALYSIS_NOT_ACTIVE",
  "ANALYSIS_NOT_COMPLETED",
  "ANALYSIS_IN_PROGRESS",
  "BAD_REQUEST",
  "HTTP_ERROR",
  "INVALID_RESPONSE",
  "ACCOUNT_DEACTIVATED",
  "EMAIL_VERIFICATION_REQUIRED",
  "INVALID_CREDENTIALS",
  "EMAIL_TAKEN",
  "USERNAME_TAKEN",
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
  if (state.phase === "idle") return null;

  const phase = state.phase;
  const showProgress = phase !== "failed";
  const rawStage = state.stageMessage;
  const stageKey = rawStage ? STAGE_MESSAGE_KEYS[rawStage] : undefined;
  const localizedStage = state.stage && STAGE_KEYS.has(state.stage) ? t(`stages.${state.stage}`) : null;
  const stageMessage = localizedStage ?? (stageKey ? t(stageKey) : null);
  const statusMessage =
    phase === "connecting"
      ? t("connectingMessage")
      : phase === "completed"
        ? t("completeMessage")
        : (stageMessage ?? t("workingFallback"));
  const errorCode = state.error?.code ?? "";
  const errorKey = ERROR_MESSAGE_KEYS[errorCode];
  const errorText = errorKey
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
        {showProgress ? (
          <span className="mono-number font-mono text-xs text-[var(--text-2)]">{state.progress}%</span>
        ) : null}
      </div>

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
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--danger)]">
            {state.error.code}
          </p>
          <p dir="auto" className="min-w-0 break-words text-sm leading-6 text-[var(--text)] [overflow-wrap:anywhere]">{errorText}</p>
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
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">
              {t("stage", { stage: localizedStage ?? state.stage })}
            </p>
          ) : null}
        </div>
      )}

      {state.sections.length > 0 ? (
        <div className="grid min-w-0 gap-2">
          <h3 className="eyebrow">{t("liveSummaries")}</h3>
          <ul className="grid min-w-0 gap-2">
            {state.sections.map((item) => (
              <li key={item.section} className="min-w-0 border border-[var(--line)] bg-[var(--bg)] p-3">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
                  {t(SECTION_KEYS[item.section])}
                </p>
                <p dir="auto" className="mt-1.5 min-w-0 break-words text-sm leading-6 text-[var(--text-2)] [overflow-wrap:anywhere]">
                  {item.summary}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {cancelError ? (
        <p role="alert" className="border border-[var(--danger)] bg-[var(--bg)] p-3 text-sm text-[var(--danger)]">
          {t("cancelError")}
        </p>
      ) : null}

      {state.analysisId && onCancel && (phase === "connecting" || phase === "streaming" || phase === "disconnected") ? (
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
      ) : null}
    </section>
  );
}

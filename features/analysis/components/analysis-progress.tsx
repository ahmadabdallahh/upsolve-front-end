"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { StreamState } from "../stream";

const STATUS_LABELS: Record<Exclude<StreamState["phase"], "idle">, string> = {
  connecting: "Connecting",
  streaming: "Streaming",
  completed: "Completed",
  failed: "Failed",
  disconnected: "Connection lost",
};

const PHASE_BORDER: Record<Exclude<StreamState["phase"], "idle">, string> = {
  connecting: "border-[var(--line-2)]",
  streaming: "border-[var(--line-2)]",
  completed: "border-[var(--ok)]",
  failed: "border-[var(--danger)]",
  disconnected: "border-[var(--warn)]",
};

const PHASE_MARK: Record<Exclude<StreamState["phase"], "idle">, string> = {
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
}

export function AnalysisProgress({ state, pollError = false, onRetry, onReset }: AnalysisProgressProps) {
  if (state.phase === "idle") return null;

  const phase = state.phase;
  const showProgress = phase !== "failed";
  const statusMessage =
    phase === "connecting"
      ? "Connecting to the analysis stream…"
      : phase === "completed"
        ? "Analysis complete. Opening report…"
        : (state.stageMessage ?? "Working on your analysis…");

  return (
    <section
      aria-label="Analysis progress"
      className={cn("grid gap-4 border bg-[var(--surface)] p-5 sm:p-6", PHASE_BORDER[phase])}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="eyebrow flex items-center gap-2.5">
          <span className={cn("size-2.5", PHASE_MARK[phase])} aria-hidden />
          {STATUS_LABELS[phase]}
        </p>
        {showProgress ? (
          <span className="mono-number font-mono text-xs text-[var(--text-2)]">{state.progress}%</span>
        ) : null}
      </div>

      {showProgress ? (
        <div
          className="h-2.5 w-full border border-[var(--line)] bg-[var(--bg)]"
          role="progressbar"
          aria-label="Analysis progress"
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
          <p className="text-sm leading-6 text-[var(--text)]">{state.error.message}</p>
        </div>
      ) : phase === "disconnected" ? (
        <div role="status" aria-live="polite" className="grid gap-1.5">
          <p className="text-sm font-semibold text-[var(--text)]">Connection lost — analysis continues.</p>
          <p className="text-sm leading-6 text-[var(--text-2)]">
            {pollError
              ? "Status check failed — retrying automatically."
              : "Checking the stored analysis status. The report opens when it completes."}
          </p>
        </div>
      ) : (
        <div role="status" aria-live="polite" className="grid gap-1.5">
          <p className="text-sm leading-6 text-[var(--text-2)]">{statusMessage}</p>
          {state.stage ? (
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">
              Stage: {state.stage}
            </p>
          ) : null}
        </div>
      )}

      {state.sections.length > 0 ? (
        <div className="grid gap-2">
          <h3 className="eyebrow">Live section summaries</h3>
          <ul className="grid gap-2">
            {state.sections.map((item) => (
              <li key={item.section} className="border border-[var(--line)] bg-[var(--bg)] p-3">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
                  {item.section}
                </p>
                <p className="mt-1.5 text-sm leading-6 text-[var(--text-2)]">{item.summary}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {phase === "failed" ? (
        <div className="flex flex-wrap gap-3">
          {state.error?.retryable ? (
            <Button onClick={onRetry} className="min-w-36">
              Retry analysis
            </Button>
          ) : null}
          <Button variant="secondary" onClick={onReset}>
            Start new analysis
          </Button>
        </div>
      ) : null}
    </section>
  );
}

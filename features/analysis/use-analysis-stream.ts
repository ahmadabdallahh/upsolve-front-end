"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { ApiError, resetCsrfToken } from "@/lib/api/client";
import type { AnalysisSelection } from "@/lib/api/contracts";
import { queryKeys } from "@/lib/api/query-keys";
import { currentPathWithSearch, loginPath } from "@/lib/return-to";
import { track } from "@/lib/analytics";
import { readAnalysisStream, sectionSummary } from "@/lib/api/sse";
import { cancelAnalysis, getAnalysis } from "./api";
import { useAnalysisStatus } from "./hooks";
import { isRetryableCode } from "./retryable";
import {
  createIdempotencyKey,
  initialStreamState,
  isAbortError,
  openAnalysisStream,
  openRetryAnalysisStream,
  streamReducer,
  toStreamFailure,
  type AnalysisAiSelection,
  type AnalysisFailure,
} from "./stream";

const MAX_POLL_FAILURES = 5;
const POLL_TIMEOUT_MS = 10 * 60_000;
const NO_POLL_ERROR = Symbol("no-poll-error");

interface RunStreamArgs {
  mode: "create" | "retry";
  handle: string;
  analysisId?: string;
  idempotencyKey: string;
  ai?: AnalysisAiSelection | null;
  selection?: AnalysisSelection | null;
}

export function useAnalysisStream() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [state, dispatch] = useReducer(streamReducer, initialStreamState);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const runIdRef = useRef(0);
  const runActiveRef = useRef(false);
  const idempotencyKeyRef = useRef<string | null>(null);
  const selectionRef = useRef<AnalysisSelection | null>(null);
  const navigatedRef = useRef<string | null>(null);
  const pollFailuresRef = useRef(0);
  const lastPollErrorRef = useRef<unknown>(NO_POLL_ERROR);
  const disconnectedAtRef = useRef<number | null>(null);

  const poll = useAnalysisStatus(
    state.analysisId ?? "",
    state.phase === "disconnected" && Boolean(state.analysisId),
  );
  const pollData = poll.data;
  const pollIsError = poll.isError;
  const pollError = poll.error;
  const refetchPoll = poll.refetch;

  const expireSession = useCallback(() => {
    resetCsrfToken();
    queryClient.removeQueries();
    router.replace(loginPath(currentPathWithSearch(), "expired"));
  }, [queryClient, router]);

  const handlePollFailure = useCallback(
    (error: unknown) => {
      if (error instanceof ApiError && error.status === 401) {
        expireSession();
        runActiveRef.current = false;
        dispatch({
          type: "poll-failed",
          failure: { code: "AUTH_REQUIRED", message: error.message, retryable: false },
        });
        return;
      }
      if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
        runActiveRef.current = false;
        dispatch({
          type: "poll-failed",
          failure: {
            code: error.code || (error.status === 404 ? "NOT_FOUND" : "FORBIDDEN"),
            message: error.message,
            retryable: false,
          },
        });
        return;
      }
      pollFailuresRef.current += 1;
      if (pollFailuresRef.current >= MAX_POLL_FAILURES) {
        const failure: AnalysisFailure = {
          code: "NETWORK_ERROR",
          message: error instanceof Error && error.message ? error.message : "Status check failed.",
          retryable: true,
        };
        runActiveRef.current = false;
        dispatch({ type: "poll-failed", failure });
      }
    },
    [expireSession],
  );

  const runStream = useCallback(
    async ({ mode, handle, analysisId, idempotencyKey, ai, selection }: RunStreamArgs) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const runId = ++runIdRef.current;
      runActiveRef.current = true;
      navigatedRef.current = null;
      pollFailuresRef.current = 0;
      lastPollErrorRef.current = NO_POLL_ERROR;
      disconnectedAtRef.current = null;
      setCancelError(false);
      setCancelling(false);

      dispatch({
        type: "start",
        handle,
        retryOfId: mode === "retry" ? (analysisId ?? null) : null,
      });

      let streamAnalysisId: string | null = null;

      try {
        const response =
          mode === "retry" && analysisId
            ? await openRetryAnalysisStream(
                analysisId,
                {
                  idempotencyKey,
                  signal: controller.signal,
                },
                ai,
              )
            : await openAnalysisStream(
                handle,
                {
                  idempotencyKey,
                  signal: controller.signal,
                },
                ai,
                selection,
              );

        if (!response.body) {
          throw new Error("The analysis stream returned no body.");
        }

        for await (const event of readAnalysisStream(response.body)) {
          if (controller.signal.aborted || runId !== runIdRef.current) return;

          switch (event.event) {
            case "meta":
              streamAnalysisId = event.data.analysisId;
              dispatch({ type: "meta", analysisId: event.data.analysisId });
              break;
            case "progress":
              dispatch({
                type: "progress",
                stage: event.data.stage,
                progress: event.data.progress,
                message: event.data.message,
              });
              break;
            case "section":
              dispatch({
                type: "section",
                section: event.data.section,
                summary: sectionSummary(event.data.output),
              });
              break;
            case "complete":
              runActiveRef.current = false;
              dispatch({ type: "complete", analysisId: event.data.analysisId });
              return;
            case "error":
              runActiveRef.current = false;
              dispatch({
                type: "error",
                failure: {
                  code: event.data.code,
                  message: event.data.message,
                  retryable: event.data.retryable,
                  stage: event.data.stage,
                  section: event.data.section,
                  details: event.data.details,
                },
              });
              return;
          }
        }

        if (controller.signal.aborted || runId !== runIdRef.current) return;
        if (streamAnalysisId) {
          dispatch({ type: "disconnected" });
        } else {
          runActiveRef.current = false;
          dispatch({
            type: "error",
            failure: {
              code: "STREAM_CLOSED",
              message: "The analysis stream ended before it started. Retry to continue.",
              retryable: true,
            },
          });
        }
      } catch (error) {
        if (controller.signal.aborted || runId !== runIdRef.current || isAbortError(error)) return;
        if (error instanceof ApiError && (error.status === 401 || error.code === "AUTH_REQUIRED")) {
          expireSession();
        }
        if (streamAnalysisId) {
          // The backend keeps processing after SSE delivery drops; poll instead of restarting.
          dispatch({ type: "disconnected" });
        } else {
          runActiveRef.current = false;
          dispatch({ type: "error", failure: toStreamFailure(error) });
        }
      }
    },
    [expireSession],
  );

  const start = useCallback(
    (handle: string, ai?: AnalysisAiSelection | null, selection?: AnalysisSelection | null) => {
      const normalized = handle.trim();
      // Reuse the in-flight key until a run terminates so a rapid double submit cannot create two analyses.
      const idempotencyKey =
        runActiveRef.current && idempotencyKeyRef.current
          ? idempotencyKeyRef.current
          : createIdempotencyKey();
      idempotencyKeyRef.current = idempotencyKey;
      selectionRef.current = selection ?? null;
      const first = !window.localStorage.getItem("upsolve:first-analysis-started");
      try {
        window.localStorage.setItem("upsolve:first-analysis-started", "1");
      } catch {}
      track(first ? "first_analysis_started" : "analysis_started");
      void runStream({
        mode: "create",
        handle: normalized,
        idempotencyKey,
        ai,
        selection: selection ?? null,
      });
    },
    [runStream],
  );

  const retry = useCallback(
    (ai?: AnalysisAiSelection | null) => {
      if (state.phase !== "failed" && state.phase !== "disconnected") return;
      if (state.phase === "disconnected" && state.analysisId) {
        pollFailuresRef.current = 0;
        lastPollErrorRef.current = NO_POLL_ERROR;
        disconnectedAtRef.current = Date.now();
        void refetchPoll();
        return;
      }
      const handle = state.handle;

      if (state.analysisId) {
        const idempotencyKey = createIdempotencyKey();
        idempotencyKeyRef.current = idempotencyKey;
        void runStream({
          mode: "retry",
          analysisId: state.analysisId,
          handle,
          idempotencyKey,
          ai,
          selection: selectionRef.current,
        });
        return;
      }

      const idempotencyKey = idempotencyKeyRef.current ?? createIdempotencyKey();
      idempotencyKeyRef.current = idempotencyKey;

      if (state.retryOfId) {
        void runStream({
          mode: "retry",
          analysisId: state.retryOfId,
          handle,
          idempotencyKey,
          ai,
          selection: selectionRef.current,
        });
        return;
      }

      // Failed before an analysis ID existed: replay the same key so create is not duplicated.
      void runStream({
        mode: "create",
        handle,
        idempotencyKey,
        ai,
        selection: selectionRef.current,
      });
    },
    [refetchPoll, runStream, state.analysisId, state.handle, state.phase, state.retryOfId],
  );

  const reset = useCallback(() => {
    abortRef.current?.abort();
    runIdRef.current += 1;
    runActiveRef.current = false;
    idempotencyKeyRef.current = null;
    selectionRef.current = null;
    navigatedRef.current = null;
    pollFailuresRef.current = 0;
    lastPollErrorRef.current = NO_POLL_ERROR;
    disconnectedAtRef.current = null;
    setCancelling(false);
    setCancelError(false);
    dispatch({ type: "reset" });
  }, []);

  const cancel = useCallback(async () => {
    const analysisId = state.analysisId;
    if (!analysisId || cancelling) return;
    setCancelError(false);
    setCancelling(true);
    try {
      await cancelAnalysis(analysisId);
      abortRef.current?.abort();
      runIdRef.current += 1;
      runActiveRef.current = false;
      dispatch({
        type: "poll-failed",
        failure: {
          code: "ANALYSIS_CANCELLED",
          message: "Analysis was cancelled.",
          retryable: false,
        },
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analysisHistory });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        expireSession();
      } else if (error instanceof ApiError && error.code === "ANALYSIS_NOT_ACTIVE") {
        try {
          const latest = await getAnalysis(analysisId);
          abortRef.current?.abort();
          runIdRef.current += 1;
          runActiveRef.current = false;
          if (latest.status === "completed") {
            dispatch({ type: "complete", analysisId: latest.id });
          } else if (latest.status === "cancelled") {
            dispatch({
              type: "poll-failed",
              failure: {
                code: "ANALYSIS_CANCELLED",
                message: "Analysis was cancelled.",
                retryable: false,
              },
            });
          } else if (latest.status === "failed") {
            const code = latest.errorCode ?? "ANALYSIS_FAILED";
            dispatch({
              type: "poll-failed",
              failure: {
                code,
                message: "Analysis could not be completed.",
                retryable: isRetryableCode(code),
              },
            });
          } else {
            dispatch({
              type: "poll-failed",
              failure: {
                code: "ANALYSIS_NOT_ACTIVE",
                message: "Analysis is no longer active.",
                retryable: false,
              },
            });
          }
        } catch {
          dispatch({
            type: "poll-failed",
            failure: {
              code: "ANALYSIS_NOT_ACTIVE",
              message: "Analysis is no longer active.",
              retryable: false,
            },
          });
        }
      } else {
        setCancelError(true);
      }
    } finally {
      setCancelling(false);
    }
  }, [cancelling, expireSession, queryClient, state.analysisId]);

  const completedId = state.phase === "completed" ? state.analysisId : null;
  useEffect(() => {
    if (!completedId || navigatedRef.current === completedId) return;
    navigatedRef.current = completedId;
    track("analysis_completed");
    void queryClient.invalidateQueries({ queryKey: queryKeys.analysisHistory });
    void queryClient.invalidateQueries({ queryKey: queryKeys.analysis(completedId) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.analysisCompareOptions });
    void queryClient.invalidateQueries({ queryKey: queryKeys.trainingPlan });
    void queryClient.invalidateQueries({ queryKey: queryKeys.aiUsage });
    void queryClient.prefetchQuery({
      queryKey: queryKeys.analysis(completedId),
      queryFn: ({ signal }) => getAnalysis(completedId, signal),
    });
    router.push(`/reports/${completedId}`);
  }, [completedId, queryClient, router]);

  useEffect(() => {
    if (state.phase !== "failed") return;
    void queryClient.invalidateQueries({ queryKey: queryKeys.aiUsage });
  }, [queryClient, state.phase]);

  useEffect(() => {
    if (state.phase !== "disconnected" || !pollData) return;
    if (state.analysisId && pollData.id !== state.analysisId) return;

    if (pollData.status === "completed") {
      runActiveRef.current = false;
      dispatch({ type: "complete", analysisId: pollData.id });
      return;
    }
    if (pollData.status === "failed" || pollData.status === "cancelled") {
      const code =
        pollData.errorCode ??
        (pollData.status === "cancelled" ? "ANALYSIS_CANCELLED" : "ANALYSIS_FAILED");
      const failure: AnalysisFailure = {
        code,
        message:
          pollData.status === "cancelled"
            ? "Analysis was cancelled."
            : "Analysis could not be completed.",
        retryable: isRetryableCode(code),
      };
      runActiveRef.current = false;
      dispatch({ type: "poll-failed", failure });
    }
  }, [pollData, state.analysisId, state.phase]);

  useEffect(() => {
    if (state.phase === "disconnected") {
      if (disconnectedAtRef.current === null) disconnectedAtRef.current = Date.now();
      return;
    }
    pollFailuresRef.current = 0;
    lastPollErrorRef.current = NO_POLL_ERROR;
    disconnectedAtRef.current = null;
  }, [state.phase]);

  useEffect(() => {
    if (state.phase !== "disconnected" || !pollIsError) return;
    const key = pollError ?? "POLL_ERROR";
    if (lastPollErrorRef.current === key) return;
    lastPollErrorRef.current = key;
    handlePollFailure(pollError ?? new ApiError("Status check failed.", 500, "NETWORK_ERROR"));
  }, [handlePollFailure, pollError, pollIsError, state.phase]);

  // Own the disabled-stream polling cadence so it cannot stack with useAnalysis refetchInterval.
  const hasPollResult = pollIsError || pollData !== undefined;
  useEffect(() => {
    if (state.phase !== "disconnected" || !state.analysisId || !hasPollResult) return;
    let timer = 0;
    let active = true;
    const tick = () => {
      if (!active) return;
      if (
        disconnectedAtRef.current !== null &&
        Date.now() - disconnectedAtRef.current >= POLL_TIMEOUT_MS
      ) {
        runActiveRef.current = false;
        dispatch({
          type: "poll-failed",
          failure: { code: "POLL_TIMEOUT", message: "Status check timed out.", retryable: true },
        });
        return;
      }
      timer = window.setTimeout(tick, 3_000);
      void refetchPoll();
    };
    timer = window.setTimeout(tick, 3_000);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [hasPollResult, pollData, pollIsError, refetchPoll, state.analysisId, state.phase]);

  const isStreamActive = state.phase === "connecting" || state.phase === "streaming";
  useEffect(() => {
    if (!isStreamActive) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isStreamActive]);

  useEffect(
    () => () => {
      runIdRef.current += 1;
      abortRef.current?.abort();
    },
    [],
  );

  return {
    state,
    start,
    retry,
    reset,
    cancel,
    cancelling,
    cancelError,
    pollError: pollIsError,
    isPolling: poll.isFetching,
  };
}

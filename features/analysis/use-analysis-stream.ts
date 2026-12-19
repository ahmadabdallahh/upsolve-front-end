"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useReducer, useRef } from "react";
import { queryKeys } from "@/lib/api/query-keys";
import { readAnalysisStream } from "@/lib/api/sse";
import { useAnalysis } from "./hooks";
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

interface RunStreamArgs {
  mode: "create" | "retry";
  handle: string;
  analysisId?: string;
  idempotencyKey: string;
  ai?: AnalysisAiSelection | null;
}

export function useAnalysisStream() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [state, dispatch] = useReducer(streamReducer, initialStreamState);

  const abortRef = useRef<AbortController | null>(null);
  const runIdRef = useRef(0);
  const runActiveRef = useRef(false);
  const idempotencyKeyRef = useRef<string | null>(null);
  const navigatedRef = useRef<string | null>(null);

  const poll = useAnalysis(state.analysisId ?? "", {
    enabled: state.phase === "disconnected" && Boolean(state.analysisId),
    pollInterval: false,
  });
  const pollData = poll.data;
  const pollIsError = poll.isError;
  const refetchPoll = poll.refetch;

  const runStream = useCallback(async ({
    mode,
    handle,
    analysisId,
    idempotencyKey,
    ai,
  }: RunStreamArgs) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const runId = ++runIdRef.current;
    runActiveRef.current = true;
    navigatedRef.current = null;

    dispatch({
      type: "start",
      handle,
      retryOfId: mode === "retry" ? (analysisId ?? null) : null,
    });

    let streamAnalysisId: string | null = null;

    try {
      const response = mode === "retry" && analysisId
        ? await openRetryAnalysisStream(analysisId, handle, {
            idempotencyKey,
            signal: controller.signal,
          }, ai)
        : await openAnalysisStream(handle, {
            idempotencyKey,
            signal: controller.signal,
          }, ai);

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
              summary: event.data.output.summary,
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
      if (streamAnalysisId) {
        // The backend keeps processing after SSE delivery drops; poll instead of restarting.
        dispatch({ type: "disconnected" });
      } else {
        runActiveRef.current = false;
        dispatch({ type: "error", failure: toStreamFailure(error) });
      }
    }
  }, []);

  const start = useCallback((handle: string, ai?: AnalysisAiSelection | null) => {
    const normalized = handle.trim();
    // Reuse the in-flight key until a run terminates so a rapid double submit cannot create two analyses.
    const idempotencyKey =
      runActiveRef.current && idempotencyKeyRef.current
        ? idempotencyKeyRef.current
        : createIdempotencyKey();
    idempotencyKeyRef.current = idempotencyKey;
    void runStream({ mode: "create", handle: normalized, idempotencyKey, ai });
  }, [runStream]);

  const retry = useCallback((ai?: AnalysisAiSelection | null) => {
    if (state.phase !== "failed" && state.phase !== "disconnected") return;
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
      });
      return;
    }

    // Failed before an analysis ID existed: replay the same key so create is not duplicated.
    void runStream({ mode: "create", handle, idempotencyKey, ai });
  }, [runStream, state.analysisId, state.handle, state.phase, state.retryOfId]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    runIdRef.current += 1;
    runActiveRef.current = false;
    idempotencyKeyRef.current = null;
    navigatedRef.current = null;
    dispatch({ type: "reset" });
  }, []);

  const completedId = state.phase === "completed" ? state.analysisId : null;
  useEffect(() => {
    if (!completedId || navigatedRef.current === completedId) return;
    navigatedRef.current = completedId;
    void queryClient.invalidateQueries({ queryKey: queryKeys.analysisHistory });
    void queryClient.invalidateQueries({ queryKey: queryKeys.analysis(completedId) });
    router.push(`/reports/${completedId}`);
  }, [completedId, queryClient, router]);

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

  // Own the disabled-stream polling cadence so it cannot stack with useAnalysis refetchInterval.
  const hasPollResult = pollIsError || pollData !== undefined;
  useEffect(() => {
    if (state.phase !== "disconnected" || !state.analysisId || !hasPollResult) return;
    let timer = 0;
    let active = true;
    const tick = () => {
      if (!active) return;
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

  useEffect(() => () => {
    runIdRef.current += 1;
    abortRef.current?.abort();
  }, []);

  return {
    state,
    start,
    retry,
    reset,
    pollError: pollIsError,
    isPolling: poll.isFetching,
  };
}

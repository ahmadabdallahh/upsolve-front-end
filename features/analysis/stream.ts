import {
  ApiError,
  apiErrorFromResponse,
  apiUrl,
  getCsrfToken,
  resetCsrfToken,
} from "@/lib/api/client";
import type { AnalysisSelection } from "@/lib/api/contracts";
import type { AnalysisSectionName } from "@/lib/api/sse";
import { isRetryableCode } from "./retryable";

export function createIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `analysis-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export interface StreamRequestOptions {
  idempotencyKey: string;
  signal?: AbortSignal;
}

export interface AnalysisAiSelection {
  provider: string;
  model: string;
}

function analysisBody(
  handle: string,
  ai?: AnalysisAiSelection | null,
  selection?: AnalysisSelection | null,
): Record<string, unknown> {
  return {
    codeforcesUsername: handle,
    ...(ai ? { aiProvider: ai.provider, aiModel: ai.model } : {}),
    ...(selection ? { selection } : {}),
  };
}

async function postAnalysisStream(
  path: string,
  body: Record<string, unknown>,
  options: StreamRequestOptions,
): Promise<Response> {
  async function send(csrfToken: string) {
    return fetch(apiUrl(path), {
      method: "POST",
      headers: {
        Accept: "text/event-stream",
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken,
        "Idempotency-Key": options.idempotencyKey,
      },
      body: JSON.stringify(body),
      credentials: "include",
      signal: options.signal,
    });
  }

  let response = await send(await getCsrfToken());
  if (response.status === 403) {
    const error = await apiErrorFromResponse(response);
    if (error.code !== "CSRF_INVALID") throw error;
    // The JSON body is replayable, so refresh once like apiFetch before failing.
    response = await send(await getCsrfToken(true));
    if (response.ok) return response;
    const retryError = await apiErrorFromResponse(response);
    if (response.status === 403 && retryError.code === "CSRF_INVALID") resetCsrfToken();
    throw retryError;
  }
  if (!response.ok) throw await apiErrorFromResponse(response);
  return response;
}

export function openAnalysisStream(
  handle: string,
  options: StreamRequestOptions,
  ai?: AnalysisAiSelection | null,
  selection?: AnalysisSelection | null,
) {
  return postAnalysisStream("/analyses", analysisBody(handle, ai, selection), options);
}

export function openRetryAnalysisStream(
  analysisId: string,
  options: StreamRequestOptions,
  ai?: AnalysisAiSelection | null,
) {
  // Retry reuses the original handle and scope; only the AI selection can change.
  const body: Record<string, unknown> = {
    ...(ai ? { aiProvider: ai.provider, aiModel: ai.model } : {}),
  };
  return postAnalysisStream(`/analyses/${encodeURIComponent(analysisId)}/retry`, body, options);
}

export type StreamPhase =
  "idle" | "connecting" | "streaming" | "completed" | "failed" | "disconnected";

export interface AnalysisSectionSummary {
  section: AnalysisSectionName;
  summary: string;
}

export interface AnalysisFailure {
  code: string;
  message: string;
  retryable: boolean;
  stage?: string;
  section?: AnalysisSectionName;
  details?: unknown;
}

export interface StreamState {
  phase: StreamPhase;
  handle: string;
  analysisId: string | null;
  retryOfId: string | null;
  progress: number;
  stage: string | null;
  stageMessage: string | null;
  sections: AnalysisSectionSummary[];
  error: AnalysisFailure | null;
}

export const initialStreamState: StreamState = {
  phase: "idle",
  handle: "",
  analysisId: null,
  retryOfId: null,
  progress: 0,
  stage: null,
  stageMessage: null,
  sections: [],
  error: null,
};

export type StreamAction =
  | { type: "start"; handle: string; retryOfId?: string | null }
  | { type: "meta"; analysisId: string }
  | { type: "progress"; stage: string; progress: number; message: string }
  | { type: "section"; section: AnalysisSectionName; summary: string }
  | { type: "complete"; analysisId: string }
  | { type: "error"; failure: AnalysisFailure }
  | { type: "disconnected" }
  | { type: "poll-failed"; failure: AnalysisFailure }
  | { type: "reset" };

function upsertSection(
  sections: AnalysisSectionSummary[],
  next: AnalysisSectionSummary,
): AnalysisSectionSummary[] {
  const index = sections.findIndex((item) => item.section === next.section);
  if (index === -1) return [...sections, next];
  const copy = [...sections];
  copy[index] = next;
  return copy;
}

export function streamReducer(state: StreamState, action: StreamAction): StreamState {
  switch (action.type) {
    case "start":
      return {
        ...initialStreamState,
        phase: "connecting",
        handle: action.handle,
        retryOfId: action.retryOfId ?? null,
      };
    case "meta":
      return {
        ...state,
        phase: "streaming",
        analysisId: action.analysisId,
        stageMessage: "Analysis started",
        error: null,
      };
    case "progress":
      return {
        ...state,
        phase: "streaming",
        progress: Math.max(state.progress, Math.min(100, action.progress)),
        stage: action.stage,
        stageMessage: action.message,
      };
    case "section":
      return {
        ...state,
        sections: upsertSection(state.sections, {
          section: action.section,
          summary: action.summary,
        }),
      };
    case "complete":
      return {
        ...state,
        phase: "completed",
        analysisId: action.analysisId,
        progress: 100,
        stageMessage: "Analysis complete",
        error: null,
      };
    case "error":
      return {
        ...state,
        phase: "failed",
        error: action.failure,
        stageMessage: action.failure.message,
      };
    case "disconnected":
      return {
        ...state,
        phase: "disconnected",
        error: null,
        stageMessage: "Connection lost — analysis continues",
      };
    case "poll-failed":
      return {
        ...state,
        phase: "failed",
        error: action.failure,
        stageMessage: action.failure.message,
      };
    case "reset":
      return { ...initialStreamState };
  }
}

export function toStreamFailure(error: unknown): AnalysisFailure {
  if (error instanceof ApiError) {
    return {
      code: error.code,
      message: error.message,
      retryable: isRetryableCode(error.code, error.retryAfter),
      ...(error.details !== undefined ? { details: error.details } : {}),
    };
  }
  return {
    code: "NETWORK_ERROR",
    message: "Could not connect to the analysis service. Check your connection and retry.",
    retryable: true,
  };
}

export function isAbortError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "AbortError"
  );
}

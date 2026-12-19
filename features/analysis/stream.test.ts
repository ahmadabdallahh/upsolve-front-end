import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, resetCsrfToken } from "@/lib/api/client";
import {
  createIdempotencyKey,
  initialStreamState,
  openAnalysisStream,
  openRetryAnalysisStream,
  streamReducer,
  toStreamFailure,
} from "./stream";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function sseResponse() {
  return new Response('event: meta\ndata: {"analysisId":"x"}\n\n', {
    status: 200,
    headers: { "Content-Type": "text/event-stream" },
  });
}

describe("analysis stream requests", () => {
  beforeEach(() => {
    resetCsrfToken();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("creates an analysis stream with CSRF, idempotency, credentials, and JSON handle", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ data: { csrfToken: "csrf-1" } }))
      .mockResolvedValueOnce(sseResponse());
    vi.stubGlobal("fetch", fetchMock);

    const response = await openAnalysisStream("tourist", { idempotencyKey: "idem-key-1" });
    expect(response.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(url).toBe("http://localhost:8000/api/v1/analyses");
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("include");
    expect(init.body).toBe(JSON.stringify({ codeforcesUsername: "tourist" }));
    expect(init.headers).toMatchObject({
      Accept: "text/event-stream",
      "Content-Type": "application/json",
      "X-CSRF-Token": "csrf-1",
      "Idempotency-Key": "idem-key-1",
    });
  });

  it("retries once with a fresh CSRF token after a CSRF_INVALID 403", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ data: { csrfToken: "csrf-old" } }))
      .mockResolvedValueOnce(
        jsonResponse({ error: { code: "CSRF_INVALID", message: "Bad CSRF token." } }, 403),
      )
      .mockResolvedValueOnce(jsonResponse({ data: { csrfToken: "csrf-new" } }))
      .mockResolvedValueOnce(sseResponse());
    vi.stubGlobal("fetch", fetchMock);

    const response = await openAnalysisStream("tourist", { idempotencyKey: "idem-1" });
    expect(response.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    const [, retryInit] = fetchMock.mock.calls[3] as [string, RequestInit];
    expect(retryInit.headers).toMatchObject({
      "X-CSRF-Token": "csrf-new",
      "Idempotency-Key": "idem-1",
    });
  });

  it("maps non-CSRF and final CSRF errors without retrying a non-CSRF 403", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ data: { csrfToken: "csrf-1" } }))
      .mockResolvedValueOnce(
        jsonResponse({ error: { code: "FORBIDDEN", message: "Denied." } }, 403),
      );
    vi.stubGlobal("fetch", fetchMock);

    const error = await openAnalysisStream("tourist", { idempotencyKey: "idem-2" }).catch(
      (err) => err,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 403, code: "FORBIDDEN" });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    resetCsrfToken();
    const finalFetch = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ data: { csrfToken: "csrf-old" } }))
      .mockResolvedValueOnce(
        jsonResponse({ error: { code: "CSRF_INVALID", message: "Old." } }, 403),
      )
      .mockResolvedValueOnce(jsonResponse({ data: { csrfToken: "csrf-new" } }))
      .mockResolvedValueOnce(
        jsonResponse({ error: { code: "CSRF_INVALID", message: "Still bad." } }, 403),
      );
    vi.stubGlobal("fetch", finalFetch);
    const finalError = await openAnalysisStream("tourist", { idempotencyKey: "idem-3" }).catch(
      (err) => err,
    );
    expect(finalError).toMatchObject({ status: 403, code: "CSRF_INVALID", message: "Still bad." });
    expect(finalFetch).toHaveBeenCalledTimes(4);
  });

  it("posts retry to the failed analysis endpoint with the retry key and original scope", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ data: { csrfToken: "csrf-retry" } }))
      .mockResolvedValueOnce(sseResponse());
    vi.stubGlobal("fetch", fetchMock);
    const failedId = "c4721c7d-5b90-4743-8db9-7ab3dfd95754";

    await openRetryAnalysisStream(failedId, { idempotencyKey: "retry-key" });

    const [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(url).toBe(`http://localhost:8000/api/v1/analyses/${failedId}/retry`);
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({}));
    expect(init.headers).toMatchObject({
      Accept: "text/event-stream",
      "Idempotency-Key": "retry-key",
    });
  });

  it("generates unique idempotency keys", () => {
    const first = createIdempotencyKey();
    const second = createIdempotencyKey();
    expect(first).not.toBe(second);
    expect(first).toMatch(/^[A-Za-z0-9._:-]{1,128}$/);
  });

  it("gates retries on stable codes and keeps network/5xx failures retryable", () => {
    expect(toStreamFailure(new ApiError("Rate limited.", 429, "RATE_LIMITED"))).toEqual({
      code: "RATE_LIMITED",
      message: "Rate limited.",
      retryable: false,
    });
    expect(
      toStreamFailure(new ApiError("Rate limited.", 429, "RATE_LIMITED", undefined, "30")),
    ).toMatchObject({
      code: "RATE_LIMITED",
      retryable: true,
    });
    for (const code of ["AUTH_REQUIRED", "VALIDATION_ERROR", "IDEMPOTENCY_CONFLICT"]) {
      expect(toStreamFailure(new ApiError("Denied.", 400, code)).retryable).toBe(false);
    }
    expect(toStreamFailure(new ApiError("Token rotated.", 403, "CSRF_INVALID")).retryable).toBe(
      true,
    );
    expect(toStreamFailure(new ApiError("Server error.", 500, "INTERNAL_ERROR")).retryable).toBe(
      true,
    );
    expect(toStreamFailure(new TypeError("Failed to fetch"))).toMatchObject({
      code: "NETWORK_ERROR",
      retryable: true,
    });
  });
});

describe("streamReducer", () => {
  it("starts connecting and moves to streaming on meta", () => {
    const started = streamReducer(initialStreamState, { type: "start", handle: "tourist" });
    expect(started).toMatchObject({ phase: "connecting", handle: "tourist", progress: 0 });

    const streaming = streamReducer(started, {
      type: "meta",
      analysisId: "c4721c7d-5b90-4743-8db9-7ab3dfd95754",
    });
    expect(streaming).toMatchObject({
      phase: "streaming",
      analysisId: "c4721c7d-5b90-4743-8db9-7ab3dfd95754",
    });
  });

  it("keeps progress monotonic and updates section summaries in place", () => {
    let state = streamReducer(initialStreamState, { type: "start", handle: "tourist" });
    state = streamReducer(state, {
      type: "progress",
      stage: "normalizing",
      progress: 40,
      message: "Normalizing",
    });
    state = streamReducer(state, {
      type: "progress",
      stage: "fetching_codeforces",
      progress: 15,
      message: "Late",
    });
    expect(state.progress).toBe(40);

    state = streamReducer(state, { type: "section", section: "performance", summary: "First" });
    state = streamReducer(state, { type: "section", section: "topics", summary: "Topics" });
    state = streamReducer(state, { type: "section", section: "performance", summary: "Updated" });
    expect(state.sections).toEqual([
      { section: "performance", summary: "Updated" },
      { section: "topics", summary: "Topics" },
    ]);
  });

  it("tracks disconnect, terminal error, completion, and reset", () => {
    let state = streamReducer(initialStreamState, { type: "start", handle: "tourist" });
    state = streamReducer(state, {
      type: "meta",
      analysisId: "c4721c7d-5b90-4743-8db9-7ab3dfd95754",
    });
    state = streamReducer(state, { type: "disconnected" });
    expect(state.phase).toBe("disconnected");

    state = streamReducer(state, {
      type: "poll-failed",
      failure: {
        code: "ANALYSIS_FAILED",
        message: "Analysis could not be completed.",
        retryable: true,
      },
    });
    expect(state.phase).toBe("failed");
    expect(state.error?.retryable).toBe(true);

    state = streamReducer(state, {
      type: "start",
      handle: "tourist",
      retryOfId: "c4721c7d-5b90-4743-8db9-7ab3dfd95754",
    });
    expect(state).toMatchObject({
      phase: "connecting",
      retryOfId: "c4721c7d-5b90-4743-8db9-7ab3dfd95754",
      analysisId: null,
    });

    state = streamReducer(state, {
      type: "complete",
      analysisId: "d4721c7d-5b90-4743-8db9-7ab3dfd95755",
    });
    expect(state).toMatchObject({
      phase: "completed",
      progress: 100,
      analysisId: "d4721c7d-5b90-4743-8db9-7ab3dfd95755",
    });

    expect(streamReducer(state, { type: "reset" }).phase).toBe("idle");
  });
});

describe("analysis stream scope selection", () => {
  beforeEach(() => resetCsrfToken());
  afterEach(() => vi.unstubAllGlobals());

  it("includes date range selection in the create request body", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ data: { csrfToken: "csrf-scope" } }))
      .mockResolvedValueOnce(sseResponse());
    vi.stubGlobal("fetch", fetchMock);

    await openAnalysisStream("tourist", { idempotencyKey: "scope-key" }, null, {
      dateRange: { from: "2026-01-01", to: "2026-01-31" },
    });

    const [, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(init.body).toBe(
      JSON.stringify({
        codeforcesUsername: "tourist",
        selection: { dateRange: { from: "2026-01-01", to: "2026-01-31" } },
      }),
    );
  });

  it("includes contestIds selection in the request body", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ data: { csrfToken: "csrf-scope" } }))
      .mockResolvedValueOnce(sseResponse());
    vi.stubGlobal("fetch", fetchMock);

    await openAnalysisStream("tourist", { idempotencyKey: "scope-key-2" }, null, {
      contestIds: [1900, 1901],
    });

    const [, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(init.body).toBe(
      JSON.stringify({
        codeforcesUsername: "tourist",
        selection: { contestIds: [1900, 1901] },
      }),
    );
  });
});

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { useAnalysisStream } from "./use-analysis-stream";

const analysisId = "c4721c7d-5b90-4743-8db9-7ab3dfd95754";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  cancelAnalysis: vi.fn(),
  getAnalysis: vi.fn(),
  poll: {
    data: undefined as unknown,
    isError: false,
    error: undefined as unknown,
    isFetching: false,
    refetch: vi.fn(async () => undefined),
  },
  pollArgs: { id: "", enabled: false },
  openAnalysisStream: vi.fn(),
  readAnalysisStream: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
}));

vi.mock("./api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./api")>();
  return { ...actual, cancelAnalysis: mocks.cancelAnalysis, getAnalysis: mocks.getAnalysis };
});

vi.mock("./hooks", () => ({
  useAnalysisStatus: (id: string, enabled: boolean) => {
    mocks.pollArgs = { id, enabled };
    return mocks.poll;
  },
}));

vi.mock("./stream", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./stream")>();
  return { ...actual, openAnalysisStream: mocks.openAnalysisStream };
});

vi.mock("@/lib/api/sse", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/sse")>();
  return { ...actual, readAnalysisStream: mocks.readAnalysisStream };
});

function wrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

function newQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

function metaThenEnd() {
  return (async function* () {
    yield {
      event: "meta",
      data: { analysisId, status: "processing", createdAt: "2026-01-03T10:15:00.000Z" },
    };
  })();
}

function idempotencyKeys() {
  return mocks.openAnalysisStream.mock.calls.map(
    (call) => (call[1] as { idempotencyKey: string }).idempotencyKey,
  );
}

describe("useAnalysisStream", () => {
  beforeEach(() => {
    mocks.poll.data = undefined;
    mocks.poll.isError = false;
    mocks.poll.error = undefined;
    mocks.poll.isFetching = false;
    mocks.poll.refetch.mockClear();
    mocks.push.mockClear();
    mocks.replace.mockClear();
    mocks.cancelAnalysis.mockReset();
    mocks.getAnalysis.mockReset();
    mocks.openAnalysisStream.mockReset().mockResolvedValue({ body: {} } as Response);
    mocks.readAnalysisStream.mockReset().mockImplementation(metaThenEnd);
  });

  it("polls a dropped stream to completion and opens the report", async () => {
    const { result, rerender } = renderHook(() => useAnalysisStream(), {
      wrapper: wrapper(newQueryClient()),
    });

    await act(async () => {
      result.current.start("tourist");
    });
    await waitFor(() => expect(result.current.state.phase).toBe("disconnected"));
    expect(result.current.state.analysisId).toBe(analysisId);
    expect(mocks.pollArgs).toEqual({ id: analysisId, enabled: true });

    mocks.poll.data = { id: analysisId, status: "completed" };
    rerender();

    await waitFor(() => expect(result.current.state.phase).toBe("completed"));
    expect(mocks.push).toHaveBeenCalledWith(`/reports/${analysisId}`);
  });

  it("gates Retry on the poll error code", async () => {
    const cases = [
      ["ANALYSIS_NOT_RETRYABLE", "failed", false],
      ["ANALYSIS_CANCELLED", "cancelled", false],
      ["RATE_LIMITED", "failed", false],
      ["ANALYSIS_FAILED", "failed", true],
    ] as const;

    for (const [code, status, retryable] of cases) {
      mocks.poll.data = { id: analysisId, status, errorCode: code };
      const { result, unmount } = renderHook(() => useAnalysisStream(), {
        wrapper: wrapper(newQueryClient()),
      });

      await act(async () => {
        result.current.start("tourist");
      });
      await waitFor(() => expect(result.current.state.phase).toBe("failed"));
      expect(result.current.state.error).toMatchObject({ code, retryable });
      unmount();
    }
  });

  it("reschedules poll retries after each failure without spinning", async () => {
    const { result, rerender } = renderHook(() => useAnalysisStream(), {
      wrapper: wrapper(newQueryClient()),
    });

    await act(async () => {
      result.current.start("tourist");
    });
    await waitFor(() => expect(result.current.state.phase).toBe("disconnected"));

    vi.useFakeTimers();
    try {
      await act(async () => {
        mocks.poll.isError = true;
        rerender();
      });
      expect(mocks.poll.refetch).not.toHaveBeenCalled();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(3_000);
      });
      expect(mocks.poll.refetch).toHaveBeenCalledTimes(1);

      // A failed refetch flips isFetching back to false; the timer must reschedule.
      await act(async () => {
        mocks.poll.isFetching = true;
        rerender();
        mocks.poll.isFetching = false;
        rerender();
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(3_000);
      });
      expect(mocks.poll.refetch).toHaveBeenCalledTimes(2);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1_000);
      });
      expect(mocks.poll.refetch).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("cancels an active analysis and surfaces the cancelled terminal state", async () => {
    mocks.cancelAnalysis.mockResolvedValueOnce({ analysisId, status: "cancelled" });
    const { result } = renderHook(() => useAnalysisStream(), {
      wrapper: wrapper(newQueryClient()),
    });

    await act(async () => {
      result.current.start("tourist");
    });
    await waitFor(() => expect(result.current.state.phase).toBe("disconnected"));

    await act(async () => {
      await result.current.cancel();
    });

    await waitFor(() => expect(result.current.state.phase).toBe("failed"));
    expect(mocks.cancelAnalysis).toHaveBeenCalledWith(analysisId);
    expect(result.current.state.error).toMatchObject({
      code: "ANALYSIS_CANCELLED",
      retryable: false,
    });
  });

  it("treats 409 ANALYSIS_NOT_ACTIVE as already finished during cancel", async () => {
    mocks.cancelAnalysis.mockRejectedValueOnce(
      new ApiError("Not active", 409, "ANALYSIS_NOT_ACTIVE"),
    );
    mocks.getAnalysis.mockResolvedValueOnce({ id: analysisId, status: "completed" });
    const { result } = renderHook(() => useAnalysisStream(), {
      wrapper: wrapper(newQueryClient()),
    });

    await act(async () => {
      result.current.start("tourist");
    });
    await waitFor(() => expect(result.current.state.phase).toBe("disconnected"));
    await act(async () => {
      await result.current.cancel();
    });
    await waitFor(() => expect(result.current.state.phase).toBe("completed"));
  });

  it("turns a 404 poll error into a terminal failure", async () => {
    const { result, rerender } = renderHook(() => useAnalysisStream(), {
      wrapper: wrapper(newQueryClient()),
    });
    await act(async () => {
      result.current.start("tourist");
    });
    await waitFor(() => expect(result.current.state.phase).toBe("disconnected"));

    mocks.poll.isError = true;
    mocks.poll.error = new ApiError("Missing", 404, "NOT_FOUND");
    rerender();

    await waitFor(() => expect(result.current.state.phase).toBe("failed"));
    expect(result.current.state.error).toMatchObject({ code: "NOT_FOUND", retryable: false });
  });

  it("redirects to login when disconnected polling returns 401", async () => {
    const queryClient = newQueryClient();
    const { result, rerender } = renderHook(() => useAnalysisStream(), {
      wrapper: wrapper(queryClient),
    });
    await act(async () => {
      result.current.start("tourist");
    });
    await waitFor(() => expect(result.current.state.phase).toBe("disconnected"));

    mocks.poll.isError = true;
    mocks.poll.error = new ApiError("Expired", 401, "AUTH_REQUIRED");
    rerender();

    await waitFor(() =>
      expect(mocks.replace).toHaveBeenCalledWith(expect.stringContaining("/login")),
    );
    expect(result.current.state.phase).toBe("failed");
  });

  it("bounds repeated poll failures into a retryable failure", async () => {
    const { result, rerender } = renderHook(() => useAnalysisStream(), {
      wrapper: wrapper(newQueryClient()),
    });
    await act(async () => {
      result.current.start("tourist");
    });
    await waitFor(() => expect(result.current.state.phase).toBe("disconnected"));

    for (let attempt = 0; attempt < 5; attempt += 1) {
      mocks.poll.isError = true;
      mocks.poll.error = new ApiError(`Temporary ${attempt}`, 500, "INTERNAL_ERROR");
      rerender();
      await act(async () => {
        await Promise.resolve();
      });
    }

    await waitFor(() => expect(result.current.state.phase).toBe("failed"));
    expect(result.current.state.error).toMatchObject({ code: "NETWORK_ERROR", retryable: true });
  });

  it("reuses the in-flight idempotency key and mints a fresh one after reset", async () => {
    const { result } = renderHook(() => useAnalysisStream(), {
      wrapper: wrapper(newQueryClient()),
    });

    await act(async () => {
      result.current.start("tourist");
      result.current.start("tourist");
    });
    const keys = idempotencyKeys();
    expect(keys).toHaveLength(2);
    expect(new Set(keys).size).toBe(1);

    await act(async () => {
      result.current.reset();
      result.current.start("tourist");
    });
    const freshKeys = idempotencyKeys();
    expect(freshKeys).toHaveLength(3);
    expect(freshKeys[2]).not.toBe(keys[0]);
  });

  it("refreshes AI usage after analysis completion and failure", async () => {
    const completionClient = newQueryClient();
    const completionInvalidate = vi.spyOn(completionClient, "invalidateQueries");
    const completed = renderHook(() => useAnalysisStream(), {
      wrapper: wrapper(completionClient),
    });
    await act(async () => {
      completed.result.current.start("tourist");
    });
    await waitFor(() => expect(completed.result.current.state.phase).toBe("disconnected"));
    mocks.poll.data = { id: analysisId, status: "completed" };
    completed.rerender();
    await waitFor(() => expect(completed.result.current.state.phase).toBe("completed"));
    expect(completionInvalidate).toHaveBeenCalledWith({ queryKey: queryKeys.aiUsage });
    completed.unmount();

    mocks.readAnalysisStream.mockImplementationOnce(async function* () {
      yield {
        event: "error",
        data: {
          code: "AI_USER_BUDGET_EXCEEDED",
          message: "Daily AI limit reached.",
          retryable: false,
        },
      };
    });
    const failureClient = newQueryClient();
    const failureInvalidate = vi.spyOn(failureClient, "invalidateQueries");
    const failed = renderHook(() => useAnalysisStream(), {
      wrapper: wrapper(failureClient),
    });
    await act(async () => {
      failed.result.current.start("tourist");
    });
    await waitFor(() => expect(failed.result.current.state.phase).toBe("failed"));
    expect(failureInvalidate).toHaveBeenCalledWith({ queryKey: queryKeys.aiUsage });
  });
});

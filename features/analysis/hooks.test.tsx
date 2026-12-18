import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useAnalysisHistory } from "./hooks";

function wrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

function page(ids: string[], nextCursor: string | null) {
  return new Response(JSON.stringify({
    data: {
      analyses: ids.map((id, index) => ({
        id,
        codeforcesUsername: "tourist",
        status: "completed",
        startedAt: "2026-01-03T10:15:01.000Z",
        completedAt: "2026-01-03T10:16:00.000Z",
        createdAt: `2026-01-03T10:1${index}:00.000Z`,
      })),
      nextCursor,
    },
  }), { status: 200, headers: { "Content-Type": "application/json" } });
}

const firstId = "c4721c7d-5b90-4743-8db9-7ab3dfd95754";
const secondId = "d4721c7d-5b90-4743-8db9-7ab3dfd95755";

describe("useAnalysisHistory", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("appends cursor pages and ends when nextCursor is null", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(page([firstId], "next-page"))
      .mockResolvedValueOnce(page([secondId], null));
    vi.stubGlobal("fetch", fetchMock);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderHook(() => useAnalysisHistory(), { wrapper: wrapper(queryClient) });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.hasNextPage).toBe(true);
    expect(result.current.data?.pages.flatMap((item) => item.analyses)).toHaveLength(1);

    await act(async () => {
      await result.current.fetchNextPage();
    });

    await waitFor(() => expect(result.current.data?.pages).toHaveLength(2));
    const all = result.current.data?.pages.flatMap((item) => item.analyses) ?? [];
    expect(all.map((item) => item.id)).toEqual([firstId, secondId]);
    expect(result.current.hasNextPage).toBe(false);
    const secondUrl = new URL(fetchMock.mock.calls[1][0] as string);
    expect(secondUrl.searchParams.get("cursor")).toBe("next-page");
  });

  it("forwards filters and keys the query by normalized filters", async () => {
    const fetchMock = vi.fn().mockResolvedValue(page([firstId], null));
    vi.stubGlobal("fetch", fetchMock);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderHook(
      () => useAnalysisHistory({ status: "failed", handle: "  tourist " }),
      { wrapper: wrapper(queryClient) },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.searchParams.get("status")).toBe("failed");
    expect(url.searchParams.get("handle")).toBe("tourist");
    expect(queryClient.getQueryCache().findAll({ queryKey: ["analyses", "history"] })).toHaveLength(1);
  });

  it("does not fetch while disabled", async () => {
    const fetchMock = vi.fn().mockResolvedValue(page([firstId], null));
    vi.stubGlobal("fetch", fetchMock);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const { result } = renderHook(
      () => useAnalysisHistory({ status: "completed" }, { enabled: false }),
      { wrapper: wrapper(queryClient) },
    );

    expect(result.current.fetchStatus).toBe("idle");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

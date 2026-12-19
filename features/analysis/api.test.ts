import { afterEach, describe, expect, it, vi } from "vitest";
import { getAnalysis, getAnalysisHistory } from "./api";

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

describe("analysis API", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("requests the newest history page and passes cursors unchanged", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { analyses: [], nextCursor: "opaque+/=" } }))
      .mockResolvedValueOnce(json({ data: { analyses: [], nextCursor: null } }));
    vi.stubGlobal("fetch", fetchMock);

    await getAnalysisHistory();
    const history = await getAnalysisHistory({}, "opaque+/=");

    expect(history.nextCursor).toBeNull();
    expect(fetchMock.mock.calls[0][0]).toBe("http://localhost:8000/api/v1/analyses?limit=20");
    const cursorUrl = new URL(fetchMock.mock.calls[1][0] as string);
    expect(cursorUrl.pathname).toBe("/api/v1/analyses");
    expect(cursorUrl.searchParams.get("cursor")).toBe("opaque+/=");
  });

  it("passes status and trimmed handle filters", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { analyses: [], nextCursor: null } }));
    vi.stubGlobal("fetch", fetchMock);

    await getAnalysisHistory({ status: "completed", handle: "  tourist  " }, "next");

    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.searchParams.get("status")).toBe("completed");
    expect(url.searchParams.get("handle")).toBe("tourist");
    expect(url.searchParams.get("cursor")).toBe("next");
    expect(url.searchParams.get("limit")).toBe("20");
  });

  it("omits empty filters", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { analyses: [], nextCursor: null } }));
    vi.stubGlobal("fetch", fetchMock);

    await getAnalysisHistory({ status: undefined, handle: "   " });

    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.searchParams.has("status")).toBe(false);
    expect(url.searchParams.has("handle")).toBe(false);
    expect(url.searchParams.has("cursor")).toBe(false);
  });

  it("returns the analysis from the report envelope", async () => {
    const analysis = {
      id: "c4721c7d-5b90-4743-8db9-7ab3dfd95754",
      codeforcesUsername: "tourist",
      status: "processing",
      startedAt: null,
      completedAt: null,
      createdAt: "2026-01-03T10:15:00.000Z",
      errorCode: null,
      fullContent: null,
    };
    const fetchMock = vi.fn().mockResolvedValueOnce(json({ data: { analysis } }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getAnalysis(analysis.id)).resolves.toEqual(analysis);
    expect(fetchMock.mock.calls[0][0]).toContain(`/api/v1/analyses/${analysis.id}`);
  });
});

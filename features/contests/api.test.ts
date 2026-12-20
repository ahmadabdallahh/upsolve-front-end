import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetCsrfToken } from "@/lib/api/client";
import { getContest, listContests, listIcpcContests } from "./api";
import { contestDetailFixture, contestSummaryFixture } from "@/test/fixtures/contests";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("contests api", () => {
  beforeEach(() => resetCsrfToken());
  afterEach(() => vi.unstubAllGlobals());

  it("lists contests with handle override and cursor without CSRF", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      json({
        data: { handle: "tourist", contests: [contestSummaryFixture], nextCursor: "next" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await listContests({ handle: "tourist", limit: 20, cursor: "abc" });

    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.pathname).toBe("/api/v1/contests");
    expect(url.searchParams.get("handle")).toBe("tourist");
    expect(url.searchParams.get("limit")).toBe("20");
    expect(url.searchParams.get("cursor")).toBe("abc");
    expect(
      new Headers((fetchMock.mock.calls[0][1] as RequestInit).headers).has("X-CSRF-Token"),
    ).toBe(false);
    expect(result.contests[0]?.contestId).toBe(1900);
  });

  it("loads the public ICPC contest list without CSRF", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      json({
        data: {
          contests: [
            {
              contestId: 105000,
              name: "ICPC Regional 2027",
              phase: "BEFORE",
              startTimeSeconds: 1767225600,
              durationSeconds: 18000,
              url: "https://codeforces.com/gym/105000",
            },
          ],
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await listIcpcContests();

    expect(fetchMock.mock.calls[0][0]).toBe("http://localhost:8000/api/v1/contests/icpc");
    expect(
      new Headers((fetchMock.mock.calls[0][1] as RequestInit).headers).has("X-CSRF-Token"),
    ).toBe(false);
    expect(result.contests[0]?.contestId).toBe(105000);
  });

  it("loads a contest detail with optional handle override", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      json({
        data: { handle: "tourist", contest: contestDetailFixture },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await getContest(1900, "tourist");

    expect(fetchMock.mock.calls[0][0]).toBe(
      "http://localhost:8000/api/v1/contests/1900?handle=tourist",
    );
    expect(result.contest.problems).toHaveLength(2);
    expect(result.contest.windowSource).toBe("rating_update_cutoff");
  });

  it("does not abort contest loads before 150s", async () => {
    vi.useFakeTimers();
    try {
      const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        });
      });
      vi.stubGlobal("fetch", fetchMock);

      let settled = false;
      const outcome = getContest(1900).then(
        (value) => {
          settled = true;
          return value;
        },
        (error: unknown) => {
          settled = true;
          return error;
        },
      );
      await vi.advanceTimersByTimeAsync(15_000);
      expect(settled).toBe(false);
      await vi.advanceTimersByTimeAsync(115_000);
      expect(settled).toBe(false);
      await vi.advanceTimersByTimeAsync(20_000);
      expect(await outcome).toMatchObject({ status: 408, code: "TIMEOUT" });
    } finally {
      vi.useRealTimers();
    }
  });
});

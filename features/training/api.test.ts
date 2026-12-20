import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetCsrfToken } from "@/lib/api/client";
import {
  getTrainingPlan,
  nextWeekTrainingPlan,
  regenerateTrainingPlan,
  syncTrainingPlan,
  updateTrainingItem,
} from "./api";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function headers(call: unknown[]) {
  return new Headers((call[1] as RequestInit | undefined)?.headers);
}

const userId = "fc2ca7ec-42b7-4e31-b71d-76df5f5272ac";
const planId = "8b2f7c55-0f8f-4a4d-9d9d-7f9f32a1b2c3";
const itemId = "item/1";

const result = {
  plan: {
    id: planId,
    userId,
    analysisId: null,
    handle: "tourist",
    status: "active" as const,
    weekStart: "2026-12-14",
    summary: "Focus on dp.",
    createdAt: "2026-12-14T00:00:00.000Z",
    lastSyncedAt: "2026-12-14T01:00:00.000Z",
    archivedAt: null,
    items: [
      {
        id: "c4721c7d-5b90-4743-8db9-7ab3dfd95754",
        planId,
        problemIdentity: "1920C",
        contestId: 1920,
        problemIndex: "C",
        title: "Partitioning the Array",
        rating: 1600,
        tags: ["math"],
        reason: "Practice number theory.",
        origin: "weak_tag" as const,
        status: "pending" as const,
        completedAt: null,
        skippedAt: null,
        createdAt: "2026-12-14T00:00:00.000Z",
      },
    ],
  },
  stats: {
    totalItems: 1,
    doneItems: 0,
    skippedItems: 0,
    pendingItems: 1,
    completionRatio: 0,
    weeklyStreak: 0,
  },
  history: [],
};

describe("training api", () => {
  beforeEach(() => resetCsrfToken());
  afterEach(() => vi.unstubAllGlobals());

  it("loads the training plan without CSRF", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(json({ data: result }));
    vi.stubGlobal("fetch", fetchMock);

    const parsed = await getTrainingPlan();

    expect(fetchMock).toHaveBeenCalledOnce();
    const call = fetchMock.mock.calls[0];
    expect(call[0]).toBe("http://localhost:8000/api/v1/training/plan");
    expect((call[1] as RequestInit).method).toBe("GET");
    expect(headers(call).get("Accept")).toBe("application/json");
    expect(headers(call).has("X-CSRF-Token")).toBe(false);
    expect(parsed).toEqual(result);
  });

  it("regenerates the plan with POST and CSRF", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(json({ data: result }));
    vi.stubGlobal("fetch", fetchMock);

    const parsed = await regenerateTrainingPlan();

    expect(fetchMock.mock.calls[0][0]).toBe("http://localhost:8000/api/v1/auth/csrf");
    const call = fetchMock.mock.calls[1];
    expect(call[0]).toBe("http://localhost:8000/api/v1/training/plan/regenerate");
    expect((call[1] as RequestInit).method).toBe("POST");
    expect(headers(call).get("Accept")).toBe("application/json");
    expect(headers(call).get("X-CSRF-Token")).toBe("token-1");
    expect(parsed).toEqual(result);
  });

  it("starts next week's plan with POST and CSRF", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-next" } }))
      .mockResolvedValueOnce(json({ data: result }));
    vi.stubGlobal("fetch", fetchMock);

    const parsed = await nextWeekTrainingPlan();

    const call = fetchMock.mock.calls[1];
    expect(call[0]).toBe("http://localhost:8000/api/v1/training/plan/next-week");
    expect((call[1] as RequestInit).method).toBe("POST");
    expect(headers(call).get("X-CSRF-Token")).toBe("token-next");
    expect(parsed).toEqual(result);
  });

  it("syncs the plan with POST and CSRF", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-sync" } }))
      .mockResolvedValueOnce(json({ data: result }));
    vi.stubGlobal("fetch", fetchMock);

    const parsed = await syncTrainingPlan();

    expect(fetchMock.mock.calls[0][0]).toBe("http://localhost:8000/api/v1/auth/csrf");
    const call = fetchMock.mock.calls[1];
    expect(call[0]).toBe("http://localhost:8000/api/v1/training/plan/sync");
    expect((call[1] as RequestInit).method).toBe("POST");
    expect(headers(call).get("Accept")).toBe("application/json");
    expect(headers(call).get("X-CSRF-Token")).toBe("token-sync");
    expect(parsed).toEqual(result);
  });

  it("updates an item with PATCH, encoded id, JSON body, and CSRF", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-2" } }))
      .mockResolvedValueOnce(json({ data: result }));
    vi.stubGlobal("fetch", fetchMock);

    const parsed = await updateTrainingItem(itemId, "done");

    const call = fetchMock.mock.calls[1];
    expect(call[0]).toBe("http://localhost:8000/api/v1/training/items/item%2F1");
    const init = call[1] as RequestInit;
    expect(init.method).toBe("PATCH");
    expect(headers(call).get("Accept")).toBe("application/json");
    expect(headers(call).get("Content-Type")).toBe("application/json");
    expect(headers(call).get("X-CSRF-Token")).toBe("token-2");
    expect(JSON.parse(init.body as string)).toEqual({ status: "done" });
    expect(parsed).toEqual(result);
  });

  it("does not abort long-running plan generation at 15s", async () => {
    vi.useFakeTimers();
    try {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(json({ data: { csrfToken: "token-long" } }))
        .mockImplementationOnce((_url: string, init?: RequestInit) => {
          return new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
          });
        });
      vi.stubGlobal("fetch", fetchMock);

      let settled = false;
      const outcome = regenerateTrainingPlan().then(
        (value) => {
          settled = true;
          return value;
        },
        (error: unknown) => {
          settled = true;
          return error;
        },
      );
      await vi.advanceTimersByTimeAsync(0);
      await vi.advanceTimersByTimeAsync(15_000);
      expect(settled).toBe(false);
      await vi.advanceTimersByTimeAsync(135_000);
      expect(await outcome).toMatchObject({ status: 408, code: "TIMEOUT" });
    } finally {
      vi.useRealTimers();
    }
  });
});

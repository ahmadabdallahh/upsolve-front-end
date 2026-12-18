import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, resetCsrfToken } from "@/lib/api/client";
import {
  getAdminAnalysisStatus,
  getAdminAnalysisVisualizations,
  getCoachStudent,
  listAdminAuditEvents,
  listCoachContests,
} from "./api";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const studentId = "1f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c";
const adminId = "2f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c";
const analysisId = "3f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c";

describe("admin analysis and coach api", () => {
  beforeEach(() => resetCsrfToken());
  afterEach(() => vi.unstubAllGlobals());

  it("covers admin analysis status, visualizations, and audit filters", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({
        data: {
          analysis: {
            id: analysisId,
            codeforcesUsername: "tourist",
            status: "processing",
            errorCode: null,
            startedAt: null,
            completedAt: null,
            createdAt: "2026-01-03T10:15:00.000Z",
          },
        },
      }))
      .mockResolvedValueOnce(json({
        data: {
          analysisId,
          ratingProgression: [],
          topicSolveRates: [],
          difficultySolveRates: [],
        },
      }))
      .mockResolvedValueOnce(json({ data: { events: [], nextCursor: null } }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getAdminAnalysisStatus(analysisId)).resolves.toMatchObject({
      analysis: { status: "processing" },
    });
    await expect(getAdminAnalysisVisualizations(analysisId)).resolves.toMatchObject({ analysisId });
    await expect(listAdminAuditEvents({
      actorUserId: adminId,
      targetUserId: studentId,
      action: "role_changed",
      limit: 20,
      cursor: "next",
    })).resolves.toEqual({ events: [], nextCursor: null });

    expect(fetchMock.mock.calls[0][0]).toBe(`http://localhost:8000/api/v1/admin/analyses/${analysisId}/status`);
    expect(fetchMock.mock.calls[1][0]).toBe(`http://localhost:8000/api/v1/admin/analyses/${analysisId}/visualizations`);
    const url = new URL(fetchMock.mock.calls[2][0] as string);
    expect(url.pathname).toBe("/api/v1/admin/audit-events");
    expect(url.searchParams.get("actorUserId")).toBe(adminId);
    expect(url.searchParams.get("targetUserId")).toBe(studentId);
    expect(url.searchParams.get("action")).toBe("role_changed");
    expect(url.searchParams.get("cursor")).toBe("next");
  });

  it("maps hidden student 404 errors and passes contest handle overrides", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ error: { code: "NOT_FOUND", message: "Student not found." } }, 404))
      .mockResolvedValueOnce(json({ data: { handle: "tourist", contests: [], nextCursor: null } }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getCoachStudent(studentId)).rejects.toMatchObject({ status: 404, code: "NOT_FOUND" } satisfies Partial<ApiError>);

    await expect(listCoachContests("tourist", { limit: 20, cursor: "abc" })).resolves.toEqual({
      handle: "tourist",
      contests: [],
      nextCursor: null,
    });
    const url = new URL(fetchMock.mock.calls[1][0] as string);
    expect(url.pathname).toBe("/api/v1/contests");
    expect(url.searchParams.get("handle")).toBe("tourist");
    expect(url.searchParams.get("cursor")).toBe("abc");
  });
});

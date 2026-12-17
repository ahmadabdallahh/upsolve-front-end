import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, resetCsrfToken } from "@/lib/api/client";
import {
  assignCoachStudent,
  deactivateAdminUser,
  fetchAdminAnalysisExport,
  getAdminAnalysisStatus,
  getAdminAnalysisVisualizations,
  getAdminUser,
  getCoachStudent,
  getMyCoaches,
  listAdminAuditEvents,
  listAdminUsers,
  listCoachContests,
  reactivateAdminUser,
  removeCoachStudent,
  revokeAdminUserSessions,
  updateAdminUserRole,
} from "./api";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function headers(call: unknown[]) {
  return new Headers((call[1] as RequestInit | undefined)?.headers);
}

const coachId = "0f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c";
const studentId = "1f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c";
const adminId = "2f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c";
const analysisId = "3f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c";

const coach = {
  id: coachId,
  username: "coach_1",
  email: "hidden@example.com",
  role: "coach",
  codeforcesHandle: null,
  isVerified: true,
  createdAt: "2026-01-02T10:15:00.000Z",
  displayName: null,
  bio: null,
  links: { website: null, github: null, linkedin: null, twitter: null, codeforces: null },
  avatarUrl: null,
};

describe("rbac api", () => {
  beforeEach(() => resetCsrfToken());
  afterEach(() => vi.unstubAllGlobals());

  it("loads student coaches without CSRF and strips email from public summaries", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(json({ data: { coaches: [coach] } }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await getMyCoaches();

    expect(fetchMock.mock.calls[0][0]).toBe("http://localhost:8000/api/v1/users/me/coaches");
    expect(headers(fetchMock.mock.calls[0]).has("X-CSRF-Token")).toBe(false);
    expect(result.coaches[0].username).toBe("coach_1");
    expect("email" in result.coaches[0]).toBe(false);
  });

  it("builds strict admin user filters as query parameters", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(json({ data: { users: [], nextCursor: null } }));
    vi.stubGlobal("fetch", fetchMock);

    await listAdminUsers({ query: "ali ahmed", role: "coach", status: "active", limit: 20, cursor: "next" });

    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.pathname).toBe("/api/v1/admin/users");
    expect(url.searchParams.get("query")).toBe("ali ahmed");
    expect(url.searchParams.get("role")).toBe("coach");
    expect(url.searchParams.get("status")).toBe("active");
    expect(url.searchParams.get("limit")).toBe("20");
    expect(url.searchParams.get("cursor")).toBe("next");
    expect(headers(fetchMock.mock.calls[0]).has("X-CSRF-Token")).toBe(false);
  });

  it("sends CSRF and JSON when changing a role", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(json({ data: { user: { ...coach, role: "admin" } } }));
    vi.stubGlobal("fetch", fetchMock);

    await updateAdminUserRole(coachId, "admin");

    const init = fetchMock.mock.calls[1][1] as RequestInit;
    expect(fetchMock.mock.calls[1][0]).toBe(`http://localhost:8000/api/v1/admin/users/${coachId}/role`);
    expect(init.method).toBe("PATCH");
    expect(headers(fetchMock.mock.calls[1]).get("X-CSRF-Token")).toBe("token-1");
    expect(JSON.parse(init.body as string)).toEqual({ role: "admin" });
  });

  it("assigns and removes coach links idempotently", async () => {
    const link = { coachId, studentId, createdBy: adminId, createdAt: "2026-01-02T10:15:00.000Z" };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(json({ data: { link } }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(assignCoachStudent(coachId, studentId)).resolves.toEqual({ link });
    expect(fetchMock.mock.calls[1][0]).toBe(`http://localhost:8000/api/v1/admin/coaches/${coachId}/students/${studentId}`);
    expect((fetchMock.mock.calls[1][1] as RequestInit).method).toBe("PUT");

    await expect(removeCoachStudent(coachId, studentId)).resolves.toBeUndefined();
    expect(fetchMock.mock.calls[2][0]).toBe(`http://localhost:8000/api/v1/admin/coaches/${coachId}/students/${studentId}`);
    expect((fetchMock.mock.calls[2][1] as RequestInit).method).toBe("DELETE");
    expect(headers(fetchMock.mock.calls[2]).get("X-CSRF-Token")).toBe("token-1");
  });

  it("downloads admin exports as raw attachments with the selected format", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response("col,value\n", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const blob = await fetchAdminAnalysisExport(analysisId, "csv");

    expect(await blob.text()).toContain("col,value");
    expect(fetchMock.mock.calls[0][0]).toBe(`http://localhost:8000/api/v1/admin/analyses/${analysisId}/export?format=csv`);
    expect(headers(fetchMock.mock.calls[0]).get("Accept")).toBe("text/csv");
    expect((fetchMock.mock.calls[0][1] as RequestInit).credentials).toBe("include");
  });

  it("covers admin mutations and read-only oversight endpoints", async () => {
    const adminUser = { ...coach, role: "coach" };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { user: { ...adminUser, coachLinks: { students: [], coaches: [] } } } }))
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(json({ data: { user: { ...adminUser, deactivatedAt: "2026-01-04T10:00:00.000Z" } } }))
      .mockResolvedValueOnce(json({ data: { user: { ...adminUser, deactivatedAt: null } } }))
      .mockResolvedValueOnce(json({ data: { userId: coachId, revokedSessions: 2 } }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getAdminUser(coachId)).resolves.toEqual({
      user: { ...adminUser, coachLinks: { students: [], coaches: [] } },
    });
    await expect(deactivateAdminUser(coachId)).resolves.toEqual({
      user: { ...adminUser, deactivatedAt: "2026-01-04T10:00:00.000Z" },
    });
    await expect(reactivateAdminUser(coachId)).resolves.toEqual({
      user: { ...adminUser, deactivatedAt: null },
    });
    await expect(revokeAdminUserSessions(coachId)).resolves.toEqual({
      userId: coachId,
      revokedSessions: 2,
    });

    expect(fetchMock.mock.calls[0][0]).toBe(`http://localhost:8000/api/v1/admin/users/${coachId}`);
    expect((fetchMock.mock.calls[2][1] as RequestInit).method).toBe("POST");
    expect(fetchMock.mock.calls[2][0]).toBe(`http://localhost:8000/api/v1/admin/users/${coachId}/deactivate`);
    expect(fetchMock.mock.calls[3][0]).toBe(`http://localhost:8000/api/v1/admin/users/${coachId}/reactivate`);
    expect(fetchMock.mock.calls[4][0]).toBe(`http://localhost:8000/api/v1/admin/users/${coachId}/sessions`);
    expect((fetchMock.mock.calls[4][1] as RequestInit).method).toBe("DELETE");
  });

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

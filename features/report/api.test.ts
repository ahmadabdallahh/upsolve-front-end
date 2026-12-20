import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetCsrfToken } from "@/lib/api/client";
import {
  createAnalysisShare,
  fetchAnalysisExport,
  getAnalysisShare,
  getSharedAnalysis,
  revokeAnalysisShare,
} from "./api";
import { fetchCoachAnalysisExport } from "@/features/rbac/coach-api";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function headers(call: unknown[]) {
  return new Headers((call[1] as RequestInit | undefined)?.headers);
}

const analysisId = "3f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c";

const analysis = {
  id: analysisId,
  codeforcesUsername: "tourist",
  status: "completed",
  startedAt: "2026-01-03T10:15:01.000Z",
  completedAt: "2026-01-03T10:16:00.000Z",
  createdAt: "2026-01-03T10:15:00.000Z",
  errorCode: null,
  fullContent: null,
};

describe("report api", () => {
  beforeEach(() => resetCsrfToken());
  afterEach(() => vi.unstubAllGlobals());

  it("downloads exports as raw attachments with the selected format", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("col,value\n", { status: 200 }))
      .mockResolvedValueOnce(new Response("%PDF-1.4", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const csv = await fetchAnalysisExport(analysisId, "csv");
    expect(await csv.text()).toContain("col,value");
    expect(fetchMock.mock.calls[0][0]).toBe(
      `http://localhost:8000/api/v1/analyses/${analysisId}/export?format=csv`,
    );
    expect(headers(fetchMock.mock.calls[0]).get("Accept")).toBe("text/csv");
    expect((fetchMock.mock.calls[0][1] as RequestInit).credentials).toBe("include");
    expect(headers(fetchMock.mock.calls[0]).has("X-CSRF-Token")).toBe(false);

    await fetchAnalysisExport(analysisId, "pdf");
    expect(headers(fetchMock.mock.calls[1]).get("Accept")).toBe("application/pdf");
  });

  it("downloads coach PDF exports with encoded ids and preserved MIME", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response("%PDF-1.4", { status: 200, headers: { "Content-Type": "application/pdf" } }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const blob = await fetchCoachAnalysisExport("student/1", analysisId, "pdf");

    expect(blob.type).toBe("application/pdf");
    expect(await blob.text()).toBe("%PDF-1.4");
    expect(fetchMock.mock.calls[0][0]).toBe(
      `http://localhost:8000/api/v1/coach/students/student%2F1/analyses/${analysisId}/export?format=pdf`,
    );
    expect(headers(fetchMock.mock.calls[0]).get("Accept")).toBe("application/pdf");
    expect((fetchMock.mock.calls[0][1] as RequestInit).credentials).toBe("include");
  });

  it("reads existing share state without creating a link", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { share: null } }))
      .mockResolvedValueOnce(
        json({
          data: {
            share: {
              analysisId,
              token: "base64url-token",
              path: "/api/v1/shared/base64url-token",
              createdAt: "2026-01-03T10:15:00.000Z",
            },
          },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getAnalysisShare(analysisId)).resolves.toEqual({ share: null });
    expect(fetchMock.mock.calls[0][0]).toBe(
      `http://localhost:8000/api/v1/analyses/${analysisId}/share`,
    );
    expect((fetchMock.mock.calls[0][1] as RequestInit).method).toBe("GET");
    expect(headers(fetchMock.mock.calls[0]).has("X-CSRF-Token")).toBe(false);

    await expect(getAnalysisShare(analysisId)).resolves.toEqual({
      share: {
        analysisId,
        token: "base64url-token",
        path: "/api/v1/shared/base64url-token",
        createdAt: "2026-01-03T10:15:00.000Z",
      },
    });
  });

  it("creates and revokes a share link with CSRF", async () => {
    const share = {
      analysisId,
      token: "base64url-token",
      path: "/api/v1/shared/base64url-token",
      createdAt: "2026-01-03T10:15:00.000Z",
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(json({ data: { share } }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(createAnalysisShare(analysisId)).resolves.toEqual(share);
    expect(fetchMock.mock.calls[1][0]).toBe(
      `http://localhost:8000/api/v1/analyses/${analysisId}/share`,
    );
    expect((fetchMock.mock.calls[1][1] as RequestInit).method).toBe("POST");
    expect(headers(fetchMock.mock.calls[1]).get("X-CSRF-Token")).toBe("token-1");

    await expect(revokeAnalysisShare(analysisId)).resolves.toBeUndefined();
    expect(fetchMock.mock.calls[2][0]).toBe(
      `http://localhost:8000/api/v1/analyses/${analysisId}/share`,
    );
    expect((fetchMock.mock.calls[2][1] as RequestInit).method).toBe("DELETE");
    expect(headers(fetchMock.mock.calls[2]).get("X-CSRF-Token")).toBe("token-1");
  });

  it("accepts share responses with nullable or populated expiresAt", async () => {
    const baseShare = {
      analysisId,
      token: "base64url-token",
      path: "/api/v1/shared/base64url-token",
      createdAt: "2026-01-03T10:15:00.000Z",
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { share: { ...baseShare, expiresAt: null } } }))
      .mockResolvedValueOnce(
        json({
          data: { share: { ...baseShare, expiresAt: "2026-01-10T10:15:00.000Z" } },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getAnalysisShare(analysisId)).resolves.toMatchObject({
      share: { expiresAt: null },
    });
    await expect(getAnalysisShare(analysisId)).resolves.toMatchObject({
      share: { expiresAt: "2026-01-10T10:15:00.000Z" },
    });
  });

  it("loads shared analyses publicly without CSRF", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(json({ data: { analysis } }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getSharedAnalysis("base64url-token")).resolves.toEqual(analysis);
    expect(fetchMock.mock.calls[0][0]).toBe("http://localhost:8000/api/v1/shared/base64url-token");
    expect(headers(fetchMock.mock.calls[0]).has("X-CSRF-Token")).toBe(false);
  });
});

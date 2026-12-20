import { afterEach, describe, expect, it, vi } from "vitest";
import { getAiUsage } from "./api";
import { resetCsrfToken } from "@/lib/api/client";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("ai api", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetCsrfToken();
  });

  it("reads ai usage without CSRF", async () => {
    const usage = {
      day: "2026-01-03",
      limit: 50,
      used: 12,
      remaining: 38,
      resetAt: "2026-01-04T00:00:00.000Z",
      appliesTo: "server_gemini",
      byokBypassesQuota: true,
      byokEndpoint: "/api/v1/ai/keys/:provider",
    };
    const fetchMock = vi.fn().mockResolvedValueOnce(json({ data: usage }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getAiUsage()).resolves.toEqual(usage);
    expect(fetchMock.mock.calls[0][0]).toBe("http://localhost:8000/api/v1/ai/usage");
    expect(
      new Headers((fetchMock.mock.calls[0][1] as RequestInit).headers).has("X-CSRF-Token"),
    ).toBe(false);
  });
});

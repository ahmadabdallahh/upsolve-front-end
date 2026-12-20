import { afterEach, describe, expect, it, vi } from "vitest";
import { deleteAiKey, getAiUsage, saveAiKey, setAiPreference } from "./api";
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

  it("sends the step-up password with key save, delete, and preference updates", async () => {
    const credential = {
      provider: "gemini",
      keyLast4: "1234",
      status: "valid",
      baseUrl: null,
      customName: null,
      customModels: [],
      createdAt: "2026-01-03T10:15:00.000Z",
      updatedAt: "2026-01-03T10:15:00.000Z",
      lastValidatedAt: "2026-01-03T10:15:00.000Z",
    };
    const preference = { provider: "gemini", model: "gemini-2.5-flash" };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(json({ data: credential }))
      .mockResolvedValueOnce(json({ data: { provider: "gemini" } }))
      .mockResolvedValueOnce(json({ data: preference }));
    vi.stubGlobal("fetch", fetchMock);

    await saveAiKey("gemini", { apiKey: "key-1234", password: "secret" });
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: "PUT" });
    expect(JSON.parse((fetchMock.mock.calls[1][1] as RequestInit).body as string)).toEqual({
      apiKey: "key-1234",
      password: "secret",
    });

    await deleteAiKey("gemini", "secret");
    expect(fetchMock.mock.calls[2][1]).toMatchObject({ method: "DELETE" });
    expect(JSON.parse((fetchMock.mock.calls[2][1] as RequestInit).body as string)).toEqual({
      password: "secret",
    });

    await setAiPreference("gemini", "gemini-2.5-flash", "secret");
    expect(fetchMock.mock.calls[3][1]).toMatchObject({ method: "PUT" });
    expect(JSON.parse((fetchMock.mock.calls[3][1] as RequestInit).body as string)).toEqual({
      provider: "gemini",
      model: "gemini-2.5-flash",
      password: "secret",
    });
  });
});

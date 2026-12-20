import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiError, apiFetch, apiUrl, getCsrfToken, resetCsrfToken } from "./client";

const okSchema = z.object({ value: z.number() });

function json(body: unknown, status = 200, headers?: HeadersInit) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function requestHeaders(call: unknown[]) {
  const init = call[1] as RequestInit | undefined;
  return new Headers(init?.headers);
}

describe("apiFetch", () => {
  beforeEach(() => {
    resetCsrfToken();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("unwraps data envelopes and sends credentials without CSRF for GET", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(json({ data: { value: 3 } }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await apiFetch("/thing", okSchema);

    expect(result).toEqual({ value: 3 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:8000/api/v1/thing");
    expect(init.credentials).toBe("include");
    expect(requestHeaders(fetchMock.mock.calls[0]).has("X-CSRF-Token")).toBe(false);
  });

  it("fetches a CSRF token before mutation requests", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(json({ data: { value: 9 } }, 201));
    vi.stubGlobal("fetch", fetchMock);

    const result = await apiFetch("/thing", okSchema, {
      method: "POST",
      body: JSON.stringify({ name: "test" }),
    });

    expect(result).toEqual({ value: 9 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toBe("http://localhost:8000/api/v1/auth/csrf");
    const [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(url).toBe("http://localhost:8000/api/v1/thing");
    expect(init.method).toBe("POST");
    expect(requestHeaders(fetchMock.mock.calls[1]).get("X-CSRF-Token")).toBe("token-1");
  });

  it("reuses a CSRF token for consecutive mutations", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(json({ data: { value: 1 } }))
      .mockResolvedValueOnce(json({ data: { value: 2 } }));
    vi.stubGlobal("fetch", fetchMock);

    await apiFetch("/one", okSchema, { method: "POST" });
    await apiFetch("/two", okSchema, { method: "PATCH" });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(await getCsrfToken()).toBe("token-1");
  });

  it("refreshes CSRF and retries once after a CSRF_INVALID 403", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(
        json({ error: { code: "CSRF_INVALID", message: "CSRF token expired." } }, 403),
      )
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-2" } }))
      .mockResolvedValueOnce(json({ data: { value: 4 } }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      apiFetch("/thing", okSchema, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "test" }),
      }),
    ).resolves.toEqual({ value: 4 });

    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(fetchMock.mock.calls[2][0]).toBe("http://localhost:8000/api/v1/auth/csrf");
    expect(requestHeaders(fetchMock.mock.calls[1]).get("X-CSRF-Token")).toBe("token-1");
    expect(requestHeaders(fetchMock.mock.calls[3]).get("X-CSRF-Token")).toBe("token-2");
    expect(fetchMock.mock.calls[3][1]).toMatchObject({ body: JSON.stringify({ name: "test" }) });
  });

  it("does not retry or reset CSRF on a non-CSRF 403", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(json({ error: { code: "FORBIDDEN", message: "Not allowed." } }, 403));
    vi.stubGlobal("fetch", fetchMock);

    const error = await apiFetch("/thing", okSchema, { method: "POST" }).catch(
      (reason: unknown) => reason,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 403, code: "FORBIDDEN", message: "Not allowed." });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await expect(getCsrfToken()).resolves.toBe("token-1");
  });

  it("keeps a newer CSRF token when a stale fetch later rejects", async () => {
    let rejectOld!: (error: unknown) => void;
    const oldRequest = new Promise<Response>((_, reject) => {
      rejectOld = reject;
    });
    const fetchMock = vi.fn().mockReturnValueOnce(oldRequest);
    vi.stubGlobal("fetch", fetchMock);

    const stale = getCsrfToken().catch((error: unknown) => error);
    resetCsrfToken();
    fetchMock.mockResolvedValueOnce(json({ data: { csrfToken: "token-new" } }));
    await expect(getCsrfToken()).resolves.toBe("token-new");
    rejectOld(new Error("old failed"));
    await expect(stale).resolves.toBeInstanceOf(Error);

    await expect(getCsrfToken()).resolves.toBe("token-new");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("shares one in-flight force refresh across concurrent callers", async () => {
    let resolveRefresh!: (value: Response) => void;
    const pending = new Promise<Response>((resolve) => {
      resolveRefresh = resolve;
    });
    const fetchMock = vi.fn().mockReturnValueOnce(pending);
    vi.stubGlobal("fetch", fetchMock);

    const first = getCsrfToken(true);
    const second = getCsrfToken(true);
    resolveRefresh(json({ data: { csrfToken: "token-refreshed" } }));

    await expect(Promise.all([first, second])).resolves.toEqual([
      "token-refreshed",
      "token-refreshed",
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("returns undefined for 204 responses", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(apiFetch("/logout", z.void(), { method: "POST" })).resolves.toBeUndefined();
  });

  it("rejects an invalid success envelope", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(json({ data: { wrong: true } }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(apiFetch("/thing", okSchema)).rejects.toMatchObject({
      status: 200,
      code: "INVALID_RESPONSE",
    });
  });

  it("times out after the default 15s timeout", async () => {
    vi.useFakeTimers();
    try {
      const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        });
      });
      vi.stubGlobal("fetch", fetchMock);

      let settled = false;
      const outcome = apiFetch("/slow", okSchema).then(
        (value) => {
          settled = true;
          return value;
        },
        (error: unknown) => {
          settled = true;
          return error;
        },
      );
      await vi.advanceTimersByTimeAsync(14_999);
      expect(settled).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect(await outcome).toMatchObject({ status: 408, code: "TIMEOUT" });
    } finally {
      vi.useRealTimers();
    }
  });

  it("honors a per-call timeoutMs instead of aborting at 15s", async () => {
    vi.useFakeTimers();
    try {
      let resolveRequest!: (response: Response) => void;
      const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
        return new Promise<Response>((resolve, reject) => {
          resolveRequest = resolve;
          init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        });
      });
      const combined = vi.fn((url: string, init?: RequestInit) =>
        url.endsWith("/auth/csrf")
          ? Promise.resolve(json({ data: { csrfToken: "token-1" } }))
          : fetchMock(url, init),
      );
      vi.stubGlobal("fetch", combined);

      let settled = false;
      const outcome = apiFetch("/slow", okSchema, {
        method: "POST",
        timeoutMs: 60_000,
      }).then(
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
      resolveRequest(json({ data: { value: 7 } }));
      await vi.advanceTimersByTimeAsync(0);
      expect(await outcome).toEqual({ value: 7 });
      expect(combined).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("apiUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("throws when NEXT_PUBLIC_API_BASE_URL is missing", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "");
    expect(() => apiUrl("/analyses")).toThrow("NEXT_PUBLIC_API_BASE_URL must be configured.");
  });

  it("uses the configured base and trims whitespace and trailing slash", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", " https://api.example/api/v1/ ");

    expect(apiUrl("analyses")).toBe("https://api.example/api/v1/analyses");
  });
});

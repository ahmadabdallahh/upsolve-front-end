import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetCsrfToken } from "@/lib/api/client";
import {
  checkUsernameAvailability,
  confirmTwoFactor,
  confirmUnsubscribe,
  disableTwoFactor,
  enableTwoFactor,
  exportAccountData,
  listActivity,
  removeAvatar,
  revokeSession,
  updateProfile,
  uploadAvatar,
  validateUnsubscribe,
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

const user = {
  id: "fc2ca7ec-42b7-4e31-b71d-76df5f5272ac",
  username: "coder_17",
  email: "coder@example.com",
  role: "user",
  codeforcesHandle: null,
  isVerified: true,
  createdAt: "2026-01-03T10:15:00.000Z",
  twoFactorEnabled: false,
};

describe("account settings api", () => {
  beforeEach(() => resetCsrfToken());
  afterEach(() => vi.unstubAllGlobals());

  it("checks username availability without CSRF", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { username: "free name", available: true } }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(checkUsernameAvailability("free name")).resolves.toEqual({
      username: "free name",
      available: true,
    });
    expect(fetchMock.mock.calls[0][0]).toBe(
      "http://localhost:8000/api/v1/users/username-available?username=free%20name",
    );
    expect(headers(fetchMock.mock.calls[0]).has("X-CSRF-Token")).toBe(false);
  });

  it("sends JSON and CSRF when updating the profile", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(json({ data: { user } }));
    vi.stubGlobal("fetch", fetchMock);

    await updateProfile({ displayName: "New Name", bio: null });

    const init = fetchMock.mock.calls[1][1] as RequestInit;
    expect(fetchMock.mock.calls[1][0]).toBe("http://localhost:8000/api/v1/users/me");
    expect(init.method).toBe("PATCH");
    expect(headers(fetchMock.mock.calls[1]).get("X-CSRF-Token")).toBe("token-1");
    expect(JSON.parse(init.body as string)).toEqual({ displayName: "New Name", bio: null });
  });

  it("uploads an avatar as multipart form data", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(json({ data: { user } }));
    vi.stubGlobal("fetch", fetchMock);

    await uploadAvatar(new File(["png"], "avatar.png", { type: "image/png" }));

    const init = fetchMock.mock.calls[1][1] as RequestInit;
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.body as FormData).get("avatar")).toMatchObject({ name: "avatar.png" });
    expect(headers(fetchMock.mock.calls[1]).has("Content-Type")).toBe(false);
  });

  it("builds paginated activity queries", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { events: [], nextCursor: null } }));
    vi.stubGlobal("fetch", fetchMock);

    await listActivity(10, "cursor-value");

    expect(fetchMock.mock.calls[0][0]).toBe(
      "http://localhost:8000/api/v1/users/me/activity?limit=10&cursor=cursor-value",
    );
  });

  it("handles 204 responses for session revocation", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(revokeSession("session-1")).resolves.toBeUndefined();
    expect(fetchMock.mock.calls[1][0]).toBe(
      "http://localhost:8000/api/v1/users/me/sessions/session-1",
    );
  });

  it("returns a blob for CSV exports", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(
        new Response("record_type,username\nprofile,coder_17", { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const blob = await exportAccountData("csv");

    expect(await blob.text()).toContain("record_type,username");
    expect(fetchMock.mock.calls[1][0]).toBe(
      "http://localhost:8000/api/v1/users/me/export?format=csv",
    );
    expect((fetchMock.mock.calls[1][1] as RequestInit).method).toBe("POST");
    expect(headers(fetchMock.mock.calls[1]).get("X-CSRF-Token")).toBe("token-1");
  });

  it("sends the export step-up password in the POST body", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await exportAccountData("json", "p@ss word");

    expect(fetchMock.mock.calls[1][0]).toBe(
      "http://localhost:8000/api/v1/users/me/export?format=json",
    );
    const init = fetchMock.mock.calls[1][1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual({ password: "p@ss word" });
  });

  it("unwraps avatar deletion and preference updates", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(json({ data: { user } }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(removeAvatar()).resolves.toEqual({ user });
    expect(fetchMock.mock.calls[1][0]).toBe("http://localhost:8000/api/v1/users/me/avatar");
    expect((fetchMock.mock.calls[1][1] as RequestInit).method).toBe("DELETE");
  });

  it("handles two-factor setup, confirmation, and disabling", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(json({ data: { message: "Verification code sent." } }, 202))
      .mockResolvedValueOnce(json({ data: { user: { ...user, twoFactorEnabled: true } } }))
      .mockResolvedValueOnce(json({ data: { user } }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(enableTwoFactor({ password: "secret" })).resolves.toEqual({
      message: "Verification code sent.",
    });
    expect(fetchMock.mock.calls[1][0]).toBe("http://localhost:8000/api/v1/users/me/two-factor");
    expect((fetchMock.mock.calls[1][1] as RequestInit).method).toBe("POST");
    expect(JSON.parse((fetchMock.mock.calls[1][1] as RequestInit).body as string)).toEqual({
      password: "secret",
    });

    await expect(confirmTwoFactor({ code: "038451" })).resolves.toEqual({
      user: { ...user, twoFactorEnabled: true },
    });
    expect(fetchMock.mock.calls[2][0]).toBe(
      "http://localhost:8000/api/v1/users/me/two-factor/confirm",
    );
    expect(JSON.parse((fetchMock.mock.calls[2][1] as RequestInit).body as string)).toEqual({
      code: "038451",
    });

    await expect(disableTwoFactor({})).resolves.toEqual({ user });
    expect(fetchMock.mock.calls[3][0]).toBe("http://localhost:8000/api/v1/users/me/two-factor");
    expect((fetchMock.mock.calls[3][1] as RequestInit).method).toBe("DELETE");
  });

  it("validates and confirms unsubscribe with separate GET preview and POST mutation", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(json({ data: { valid: true } }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(validateUnsubscribe("a/b+c")).resolves.toEqual({ valid: true });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0][0]).toBe(
      "http://localhost:8000/api/v1/preferences/unsubscribe?token=a%2Fb%2Bc",
    );
    expect((fetchMock.mock.calls[0][1] as RequestInit).method).toBe("GET");
    expect(headers(fetchMock.mock.calls[0]).has("X-CSRF-Token")).toBe(false);

    const confirmFetch = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(json({ data: { weeklySummary: false } }));
    vi.stubGlobal("fetch", confirmFetch);
    await expect(confirmUnsubscribe("a/b+c")).resolves.toEqual({ weeklySummary: false });
    expect(confirmFetch.mock.calls[1][0]).toBe(
      "http://localhost:8000/api/v1/preferences/unsubscribe",
    );
    expect((confirmFetch.mock.calls[1][1] as RequestInit).method).toBe("POST");
    expect(headers(confirmFetch.mock.calls[1]).get("X-CSRF-Token")).toBe("token-1");
    expect(JSON.parse((confirmFetch.mock.calls[1][1] as RequestInit).body as string)).toEqual({
      token: "a/b+c",
    });
  });
});

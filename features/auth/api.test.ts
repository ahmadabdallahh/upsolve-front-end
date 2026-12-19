import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetCsrfToken } from "@/lib/api/client";
import {
  forgotPassword,
  googleLinkUrl,
  googleLoginUrl,
  login,
  logout,
  reactivateAccount,
  resendTwoFactor,
  resetPassword,
  verifyTwoFactor,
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
  isVerified: true,
  createdAt: "2026-01-03T10:15:00.000Z",
};

describe("auth api", () => {
  beforeEach(() => resetCsrfToken());
  afterEach(() => vi.unstubAllGlobals());

  it("requests a password reset without leaking account existence", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(
        json(
          {
            data: { message: "If an account matches, password-reset instructions will be sent." },
          },
          202,
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(forgotPassword({ email: "coder@example.com" })).resolves.toEqual({
      message: "If an account matches, password-reset instructions will be sent.",
    });
    const init = fetchMock.mock.calls[1][1] as RequestInit;
    expect(fetchMock.mock.calls[1][0]).toBe("http://localhost:8000/api/v1/auth/password/forgot");
    expect(init.method).toBe("POST");
    expect(headers(fetchMock.mock.calls[1]).get("X-CSRF-Token")).toBe("token-1");
    expect(JSON.parse(init.body as string)).toEqual({ email: "coder@example.com" });
  });

  it("posts reset password payload and handles 204", async () => {
    const token = "A".repeat(43);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      resetPassword({
        email: "coder@example.com",
        token,
        newPassword: "a".repeat(12),
      }),
    ).resolves.toBeUndefined();
    const init = fetchMock.mock.calls[1][1] as RequestInit;
    expect(fetchMock.mock.calls[1][0]).toBe("http://localhost:8000/api/v1/auth/password/reset");
    expect(JSON.parse(init.body as string)).toEqual({
      email: "coder@example.com",
      token,
      newPassword: "a".repeat(12),
    });
  });

  it("returns the two-factor challenge from login instead of a user", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(
        json(
          {
            data: {
              twoFactorRequired: true,
              email: "coder@example.com",
              challengeToken: "challenge-1",
            },
          },
          202,
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      login({
        identifier: "coder_17",
        password: "correct horse battery",
      }),
    ).resolves.toEqual({
      twoFactorRequired: true,
      email: "coder@example.com",
      challengeToken: "challenge-1",
    });
  });

  it("returns the user and defaults twoFactorEnabled when absent", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(json({ data: { user } }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      login({
        identifier: "coder_17",
        password: "correct horse battery",
      }),
    ).resolves.toEqual({ user: { ...user, twoFactorEnabled: false } });
  });

  it("verifies and resends two-factor email codes", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(json({ data: { user } }))
      .mockResolvedValueOnce(json({ data: { message: "Code resent." } }, 202));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      verifyTwoFactor({
        email: "coder@example.com",
        code: "038451",
        challengeToken: "challenge-1",
      }),
    ).resolves.toEqual({
      ...user,
      twoFactorEnabled: false,
    });
    expect(fetchMock.mock.calls[1][0]).toBe("http://localhost:8000/api/v1/auth/login/two-factor");
    expect(JSON.parse((fetchMock.mock.calls[1][1] as RequestInit).body as string)).toEqual({
      email: "coder@example.com",
      code: "038451",
      challengeToken: "challenge-1",
    });

    await expect(
      resendTwoFactor({ email: "coder@example.com", challengeToken: "challenge-1" }),
    ).resolves.toEqual({ message: "Code resent." });
    expect(fetchMock.mock.calls[2][0]).toBe(
      "http://localhost:8000/api/v1/auth/login/two-factor/resend",
    );
    expect(JSON.parse((fetchMock.mock.calls[2][1] as RequestInit).body as string)).toEqual({
      email: "coder@example.com",
      challengeToken: "challenge-1",
    });
  });

  it("builds the Google OAuth login and link URLs", () => {
    expect(googleLoginUrl()).toBe("http://localhost:8000/api/v1/auth/google");
    expect(googleLinkUrl()).toBe("http://localhost:8000/api/v1/auth/google/link");
  });

  it("treats a 401 logout as success", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(json({ error: { code: "AUTH_REQUIRED", message: "Expired." } }, 401));
    vi.stubGlobal("fetch", fetchMock);

    await expect(logout()).resolves.toBeUndefined();
  });

  it("reactivates a deactivated account through the public endpoint", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ data: { csrfToken: "token-1" } }))
      .mockResolvedValueOnce(json({ data: { user, message: "Account reactivated." } }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      reactivateAccount({ email: "coder@example.com", password: "correct horse battery" }),
    ).resolves.toMatchObject({ message: "Account reactivated." });
    expect(fetchMock.mock.calls[1][0]).toBe("http://localhost:8000/api/v1/auth/reactivate");
    expect(JSON.parse((fetchMock.mock.calls[1][1] as RequestInit).body as string)).toEqual({
      email: "coder@example.com",
      password: "correct horse battery",
    });
  });
});

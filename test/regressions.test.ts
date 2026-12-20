import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiError, apiFetch } from "@/lib/api/client";
import { analysisShareSchema } from "@/features/report/api";
import { parseCustomModelsText, providerKeyFormSchema } from "@/features/ai/schemas";
import {
  clearAccountPreferences,
  parseRuntimePreferences,
  PREFERENCES_STORAGE_KEY,
} from "@/lib/preferences";
import { safeNextPath, loginPath } from "@/lib/return-to";
import { errorMessage, formatDate } from "@/lib/utils";

describe("new regression coverage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.lang = "en";
    window.localStorage.clear();
  });

  it("maps email and username conflicts in English and Arabic", () => {
    document.documentElement.lang = "en";
    expect(errorMessage(new ApiError("conflict", 409, "EMAIL_IN_USE"))).toMatch(/email/i);
    expect(errorMessage(new ApiError("conflict", 409, "CONFLICT"))).toMatch(/username/i);
    document.documentElement.lang = "ar";
    expect(errorMessage(new ApiError("conflict", 409, "EMAIL_IN_USE"))).toContain("البريد");
    expect(errorMessage(new ApiError("conflict", 409, "CONFLICT"))).toContain("اسم المستخدم");
  });

  it("validates same-origin next paths", () => {
    expect(safeNextPath("/reports/abc?x=1")).toBe("/reports/abc?x=1");
    expect(safeNextPath("//evil.com")).toBeNull();
    expect(safeNextPath("https://evil.com/x")).toBeNull();
    expect(safeNextPath("/\\evil.com")).toBeNull();
    expect(loginPath("https://evil.com", "expired")).toBe("/login?reason=expired");
    expect(loginPath("/training", "expired")).toBe("/login?next=%2Ftraining&reason=expired");
  });

  it("rejects corrupt stored preferences and clears them", () => {
    expect(parseRuntimePreferences({ theme: "dark", timezone: "Mars/Olympus" })).toEqual({
      theme: "dark",
    });
    expect(parseRuntimePreferences({ theme: "neon" })).toBeNull();
    clearAccountPreferences();
    expect(window.localStorage.getItem(PREFERENCES_STORAGE_KEY)).toBeNull();
  });

  it("formats invalid dates with a fallback instead of throwing", () => {
    expect(formatDate("not-a-date")).toBe("—");
    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({ timezone: "Invalid/Zone", dateFormat: "mdy" }),
    );
    expect(formatDate("2026-01-03T10:15:00.000Z")).not.toBe("—");
  });

  it("rejects 204 responses for body-expecting schemas and accepts void", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 204 })),
    );
    await expect(
      apiFetch("/x", z.object({ ok: z.boolean() }), { csrf: false }),
    ).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
    });
    await expect(apiFetch("/x", z.void(), { csrf: false })).resolves.toBeUndefined();
  });

  it("mirrors backend AI key limits", () => {
    expect(providerKeyFormSchema.safeParse({ apiKey: "abc" }).success).toBe(false);
    expect(providerKeyFormSchema.safeParse({ apiKey: "abcd" }).success).toBe(true);
    const many = Array.from({ length: 51 }, (_, i) => `model-${i}`).join("\n");
    expect(parseCustomModelsText(many).error).toMatch(/50/);
  });

  it("validates share fields including path and createdAt", () => {
    expect(
      analysisShareSchema.parse({
        analysisId: "3f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c",
        token: "t",
        path: "/api/v1/shared/t",
        createdAt: "2026-01-03T10:15:00.000Z",
      }),
    ).toEqual({
      analysisId: "3f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c",
      token: "t",
      path: "/api/v1/shared/t",
      createdAt: "2026-01-03T10:15:00.000Z",
    });
    expect(
      analysisShareSchema.safeParse({
        analysisId: "3f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c",
        token: "t",
      }).success,
    ).toBe(false);
  });

  it("formats AI_USER_BUDGET_EXCEEDED details instead of try again tomorrow", () => {
    document.documentElement.lang = "en";
    const message = errorMessage(
      new ApiError("quota", 429, "AI_USER_BUDGET_EXCEEDED", {
        limit: 50,
        used: 50,
        remaining: 0,
        resetAt: "2026-01-04T00:00:00.000Z",
        byokEndpoint: "/api/v1/ai/keys/:provider",
      }),
    );
    expect(message).toContain("Daily AI section request limit reached: 50 of 50");
    expect(message).toContain("/api/v1/ai/keys/:provider");
    expect(message).not.toMatch(/tomorrow/i);
    document.documentElement.lang = "ar";
    expect(
      errorMessage(
        new ApiError("quota", 429, "AI_USER_BUDGET_EXCEEDED", {
          limit: 50,
          used: 50,
          remaining: 0,
          resetAt: "2026-01-04T00:00:00.000Z",
          byokEndpoint: "/api/v1/ai/keys/:provider",
        }),
      ),
    ).toContain("طلبات أقسام الذكاء الاصطناعي");
    expect(
      errorMessage(
        new ApiError("quota", 429, "AI_USER_BUDGET_EXCEEDED", {
          limit: 50,
          used: 50,
          remaining: 0,
          resetAt: "2026-01-04T00:00:00.000Z",
          byokEndpoint: "/api/v1/ai/keys/:provider",
        }),
      ),
    ).toContain("50");
  });
});

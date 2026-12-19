import { describe, expect, it } from "vitest";
import {
  AVATAR_MAX_BYTES,
  changePasswordFormSchema,
  deactivateFormSchema,
  emailChangeFormSchema,
  preferencesFormSchema,
  profileFormSchema,
  reactivateFormSchema,
  twoFactorConfirmFormSchema,
  twoFactorPasswordFormSchema,
  unlinkGoogleFormSchema,
  validateAvatarFileKey,
} from "./schemas";
import type { Preferences } from "@/lib/api/contracts";

const preferences: Preferences = {
  theme: "system",
  language: "en",
  timezone: "UTC",
  dateFormat: "mdy",
  defaultLandingPage: "dashboard",
  tableDensity: "comfortable",
  defaultAnalysisStatus: "all",
  notifications: {
    securityAlerts: true,
    analysisEmails: true,
    weeklySummary: true,
    productUpdates: true,
    mentions: true,
  },
};

const profile = {
  username: "coder_17",
  codeforcesHandle: "tourist",
  displayName: "Coder",
  bio: "Competitive programmer",
  links: {
    website: "https://example.com",
    github: "",
    linkedin: "",
    twitter: "",
    codeforces: "https://codeforces.com/profile/tourist",
  },
};

describe("account settings schemas", () => {
  it("accepts a complete profile and clears links with empty strings", () => {
    expect(profileFormSchema.safeParse(profile).success).toBe(true);
  });

  it("rejects invalid usernames, handles, and non-http links", () => {
    expect(profileFormSchema.safeParse({ ...profile, username: "bad name" }).success).toBe(false);
    expect(
      profileFormSchema.safeParse({ ...profile, codeforcesHandle: "bad handle" }).success,
    ).toBe(false);
    expect(
      profileFormSchema.safeParse({
        ...profile,
        links: { ...profile.links, website: "ftp://example.com" },
      }).success,
    ).toBe(false);
    expect(profileFormSchema.safeParse({ ...profile, bio: "x".repeat(501) }).success).toBe(false);
  });

  it("validates timezones with Intl", () => {
    expect(preferencesFormSchema.safeParse(preferences).success).toBe(true);
    expect(
      preferencesFormSchema.safeParse({ ...preferences, timezone: "Mars/Olympus" }).success,
    ).toBe(false);
  });

  it("enforces password byte length and confirmation", () => {
    const valid = {
      currentPassword: "old-password",
      newPassword: "new-password-12",
      confirmPassword: "new-password-12",
    };
    expect(changePasswordFormSchema.safeParse(valid).success).toBe(true);
    expect(
      changePasswordFormSchema.safeParse({ ...valid, confirmPassword: "different" }).success,
    ).toBe(false);
    expect(changePasswordFormSchema.safeParse({ ...valid, newPassword: "short" }).success).toBe(
      false,
    );
    expect(changePasswordFormSchema.safeParse({ ...valid, currentPassword: "" }).success).toBe(
      true,
    );
  });

  it("validates email, reactivation, and deactivation payloads", () => {
    expect(emailChangeFormSchema.safeParse({ email: " NEW@example.com " }).success).toBe(true);
    expect(
      reactivateFormSchema.safeParse({ email: "a@b.com", password: "x".repeat(73) }).success,
    ).toBe(false);
    expect(deactivateFormSchema.safeParse({}).success).toBe(true);
    expect(deactivateFormSchema.safeParse({ password: "" }).success).toBe(false);
  });

  it("validates two-factor payloads", () => {
    expect(twoFactorPasswordFormSchema.safeParse({}).success).toBe(true);
    expect(twoFactorPasswordFormSchema.safeParse({ password: "" }).success).toBe(false);
    expect(twoFactorPasswordFormSchema.safeParse({ password: "secret" }).success).toBe(true);
    expect(twoFactorConfirmFormSchema.safeParse({ code: "038451" }).success).toBe(true);
    expect(twoFactorConfirmFormSchema.safeParse({ code: "12345" }).success).toBe(false);
  });

  it("uses translated validation messages for unlink password and profile limits", () => {
    const unlink = unlinkGoogleFormSchema.safeParse({ password: "" });
    expect(unlink.success).toBe(false);
    expect(unlink.error?.issues[0]?.message).toBe("Password is required.");
    const profileError = profileFormSchema.safeParse({
      ...profile,
      codeforcesHandle: "ab",
      bio: "x".repeat(501),
    });
    expect(profileError.error?.issues.map((issue) => issue.message)).toContain(
      "Enter at least 3 characters.",
    );
    expect(profileError.error?.issues.map((issue) => issue.message)).toContain(
      "Use at most 500 characters.",
    );
  });

  it("accepts only JPEG, PNG, or WebP up to 2 MB", () => {
    expect(validateAvatarFileKey(new File(["a"], "a.gif", { type: "image/gif" }))).toBe("fileType");
    const large = new File(["a"], "big.png", { type: "image/png" });
    Object.defineProperty(large, "size", { value: AVATAR_MAX_BYTES + 1 });
    expect(validateAvatarFileKey(large)).toBe("fileSize");
  });
});

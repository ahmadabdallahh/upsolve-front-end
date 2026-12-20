import { describe, expect, it } from "vitest";
import {
  emailFromIdentifier,
  emailSchema,
  loginFormSchema,
  signupFormSchema,
  signupPasswordSchema,
  toLoginPayload,
  toSignupPayload,
  usernameSchema,
  verifyEmailFormSchema,
  verificationCodeSchema,
} from "./schemas";

describe("usernameSchema", () => {
  it("accepts 3–32 letters, digits, and underscores and normalizes case/space", () => {
    expect(usernameSchema.parse("  Coder_17 ")).toBe("coder_17");
    expect(usernameSchema.parse("abc")).toBe("abc");
    expect(usernameSchema.parse("a".repeat(32))).toBe("a".repeat(32));
  });

  it("rejects short, long, and invalid usernames", () => {
    expect(usernameSchema.safeParse("ab").success).toBe(false);
    expect(usernameSchema.safeParse("a".repeat(33)).success).toBe(false);
    expect(usernameSchema.safeParse("coder-17").success).toBe(false);
    expect(usernameSchema.safeParse("coder 17").success).toBe(false);
  });
});

describe("emailSchema", () => {
  it("trims and lowercases a valid email", () => {
    expect(emailSchema.parse("  Coder@Example.COM ")).toBe("coder@example.com");
  });

  it("rejects invalid email and enforces the 254-character limit", () => {
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
    const length253 = `${"a".repeat(64)}@${"b".repeat(63)}.${"c".repeat(62)}.${"d".repeat(57)}.com`;
    expect(length253.length).toBe(253);
    expect(emailSchema.safeParse(length253).success).toBe(true);
    const length254 = `${length253}m`;
    expect(length254.length).toBe(254);
    expect(emailSchema.safeParse(length254).success).toBe(true);
    expect(emailSchema.safeParse(`${length254}m`).success).toBe(false);
  });
});

describe("password byte limits", () => {
  it("enforces 12–72 UTF-8 bytes for signup using TextEncoder", () => {
    expect(signupPasswordSchema.safeParse("a".repeat(11)).success).toBe(false);
    expect(signupPasswordSchema.safeParse("a".repeat(12)).success).toBe(true);
    expect(signupPasswordSchema.safeParse("a".repeat(72)).success).toBe(true);
    expect(signupPasswordSchema.safeParse("a".repeat(73)).success).toBe(false);
    expect(signupPasswordSchema.safeParse("é".repeat(6)).success).toBe(true);
    expect(signupPasswordSchema.safeParse("é".repeat(5)).success).toBe(false);
    expect(signupPasswordSchema.safeParse("😀".repeat(18)).success).toBe(true);
    expect(signupPasswordSchema.safeParse("😀".repeat(19)).success).toBe(false);
  });

  it("requires non-empty login password up to 72 UTF-8 bytes", () => {
    expect(loginFormSchema.safeParse({ identifier: "coder", password: "" }).success).toBe(false);
    expect(
      loginFormSchema.safeParse({ identifier: "coder", password: "a".repeat(72) }).success,
    ).toBe(true);
    expect(
      loginFormSchema.safeParse({ identifier: "coder", password: "é".repeat(37) }).success,
    ).toBe(false);
  });
});

describe("signupFormSchema", () => {
  const valid = {
    username: "Coder_17",
    email: "Coder@Example.com",
    password: "correct horse battery",
    confirmPassword: "correct horse battery",
  };

  it("accepts matching confirm password", () => {
    const parsed = signupFormSchema.parse(valid);
    expect(parsed.username).toBe("coder_17");
    expect(parsed.email).toBe("coder@example.com");
    expect(parsed.codeforcesHandle).toBeUndefined();
  });

  it("validates an optional Codeforces handle when provided", () => {
    expect(signupFormSchema.safeParse({ ...valid, codeforcesHandle: "  " }).success).toBe(true);
    const parsed = signupFormSchema.parse({ ...valid, codeforcesHandle: "  tourist  " });
    expect(parsed.codeforcesHandle).toBe("tourist");
    const invalid = signupFormSchema.safeParse({ ...valid, codeforcesHandle: "bad handle!" });
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      expect(invalid.error.issues.some((issue) => issue.path.includes("codeforcesHandle"))).toBe(
        true,
      );
    }
  });

  it("reports confirm password mismatch on confirmPassword", () => {
    const result = signupFormSchema.safeParse({ ...valid, confirmPassword: "different password" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.includes("confirmPassword"))).toBe(
        true,
      );
    }
  });
});

describe("verification code and email", () => {
  it("accepts exactly six digits only", () => {
    expect(verificationCodeSchema.safeParse("038451").success).toBe(true);
    expect(verificationCodeSchema.safeParse("03845").success).toBe(false);
    expect(verificationCodeSchema.safeParse("0384512").success).toBe(false);
    expect(verificationCodeSchema.safeParse("03845a").success).toBe(false);
    expect(verificationCodeSchema.safeParse(" 038451").success).toBe(false);
  });

  it("validates verify payload with normalized email", () => {
    const parsed = verifyEmailFormSchema.parse({ email: " Coder@Example.com ", code: "038451" });
    expect(parsed).toEqual({ email: "coder@example.com", code: "038451" });
  });
});

describe("payload normalization", () => {
  it("normalizes signup payload and strips confirmPassword", () => {
    const payload = toSignupPayload({
      username: "  Coder_17 ",
      email: " Coder@Example.com ",
      password: "correct horse battery",
      confirmPassword: "correct horse battery",
    });
    expect(payload).toEqual({
      username: "coder_17",
      email: "coder@example.com",
      password: "correct horse battery",
    });
    expect("confirmPassword" in payload).toBe(false);
  });

  it("normalizes login identifier to trimmed lowercase", () => {
    const values = loginFormSchema.parse({
      identifier: "  Coder_17 ",
      password: "correct horse battery",
    });
    expect(toLoginPayload(values)).toEqual({
      identifier: "coder_17",
      password: "correct horse battery",
    });
  });

  it("extracts an email identifier only when valid", () => {
    expect(emailFromIdentifier(" Coder@Example.com ")).toBe("coder@example.com");
    expect(emailFromIdentifier("coder_17")).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import {
  forgotPasswordFormSchema,
  resetPasswordFormSchema,
  toForgotPasswordPayload,
  toResetPasswordPayload,
  twoFactorCodeFormSchema,
} from "./schemas";

describe("password reset and two-factor schemas", () => {
  const token = "A".repeat(43);

  it("normalizes forgot-password email payload", () => {
    expect(forgotPasswordFormSchema.parse({ email: " Coder@Example.com " })).toEqual({
      email: "coder@example.com",
    });
    expect(toForgotPasswordPayload({ email: " Coder@Example.com " })).toEqual({
      email: "coder@example.com",
    });
  });

  it("trims pasted whitespace around reset tokens", () => {
    const parsed = resetPasswordFormSchema.parse({
      email: "coder@example.com",
      token: `  ${token}\n`,
      newPassword: "a".repeat(12),
      confirmPassword: "a".repeat(12),
    });
    expect(parsed.token).toBe(token);
  });

  it("validates 43-character base64url reset tokens", () => {
    expect(
      resetPasswordFormSchema.safeParse({
        email: "coder@example.com",
        token,
        newPassword: "a".repeat(12),
        confirmPassword: "a".repeat(12),
      }).success,
    ).toBe(true);
    expect(
      resetPasswordFormSchema.safeParse({
        email: "coder@example.com",
        token: "short",
        newPassword: "a".repeat(12),
        confirmPassword: "a".repeat(12),
      }).success,
    ).toBe(false);
    expect(
      resetPasswordFormSchema.safeParse({
        email: "coder@example.com",
        token: `${"A".repeat(42)}!`,
        newPassword: "a".repeat(12),
        confirmPassword: "a".repeat(12),
      }).success,
    ).toBe(false);
  });

  it("enforces reset password byte limits and confirmation", () => {
    const base = { email: "coder@example.com", token, newPassword: "a".repeat(12) };
    expect(
      resetPasswordFormSchema.safeParse({ ...base, confirmPassword: "a".repeat(12) }).success,
    ).toBe(true);
    expect(
      resetPasswordFormSchema.safeParse({ ...base, confirmPassword: "different" }).success,
    ).toBe(false);
    expect(
      resetPasswordFormSchema.safeParse({ ...base, newPassword: "short", confirmPassword: "short" })
        .success,
    ).toBe(false);
    expect(
      resetPasswordFormSchema.safeParse({
        ...base,
        newPassword: "é".repeat(37),
        confirmPassword: "é".repeat(37),
      }).success,
    ).toBe(false);
  });

  it("strips confirm password from reset payload", () => {
    const values = resetPasswordFormSchema.parse({
      email: " Coder@Example.com ",
      token,
      newPassword: "a".repeat(12),
      confirmPassword: "a".repeat(12),
    });
    expect(toResetPasswordPayload(values)).toEqual({
      email: "coder@example.com",
      token,
      newPassword: "a".repeat(12),
    });
  });

  it("accepts only six-digit two-factor codes", () => {
    expect(twoFactorCodeFormSchema.safeParse({ code: "038451" }).success).toBe(true);
    expect(twoFactorCodeFormSchema.safeParse({ code: "3845" }).success).toBe(false);
  });
});

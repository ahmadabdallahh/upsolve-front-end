import { z } from "zod";
import { codeforcesHandleSchema } from "@/features/analysis/schemas";

const encoder = new TextEncoder();

export function utf8ByteLength(value: string): number {
  return encoder.encode(value).length;
}

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username must be 3–32 letters, digits, or underscores.")
  .max(32, "Username must be 3–32 letters, digits, or underscores.")
  .regex(/^[a-z0-9_]+$/, "Username must use only letters, digits, or underscores.");

export const emailSchema = z
  .string()
  .trim()
  .email("Enter a valid email address.")
  .max(254, "Email must be 254 characters or fewer.")
  .transform((email) => email.toLowerCase());

export const verificationCodeSchema = z
  .string()
  .regex(/^\d{6}$/, "Enter the 6-digit verification code.");

export const signupPasswordSchema = z.string().superRefine((password, context) => {
  const bytes = utf8ByteLength(password);
  if (bytes < 12 || bytes > 72) {
    context.addIssue({
      code: "custom",
      message: "Password must be at least 12 characters (max 72 UTF-8 bytes).",
    });
  }
});

export const loginPasswordSchema = z
  .string()
  .min(1, "Password is required.")
  .superRefine((password, context) => {
    if (utf8ByteLength(password) > 72) {
      context.addIssue({
        code: "custom",
        message: "Password must not exceed 72 UTF-8 bytes.",
      });
    }
  });

export const optionalCodeforcesHandleSchema = z
  .string()
  .trim()
  .optional()
  .superRefine((value, context) => {
    if (!value) return;
    const parsed = codeforcesHandleSchema.safeParse(value);
    if (parsed.success) return;
    for (const issue of parsed.error.issues) {
      context.addIssue({ code: "custom", message: issue.message });
    }
  });

export const signupFormSchema = z
  .object({
    username: usernameSchema,
    email: emailSchema,
    password: signupPasswordSchema,
    confirmPassword: z.string().min(1, "Confirm your password."),
    codeforcesHandle: optionalCodeforcesHandleSchema,
  })
  .superRefine((values, context) => {
    if (values.password !== values.confirmPassword) {
      context.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Passwords do not match.",
      });
    }
  });

export const signupPayloadSchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: signupPasswordSchema,
});

export const loginFormSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Enter your username or email.")
    .max(254, "Username or email must be 254 characters or fewer.")
    .transform((identifier) => identifier.toLowerCase()),
  password: loginPasswordSchema,
});

export const verifyEmailFormSchema = z.object({
  email: emailSchema,
  code: verificationCodeSchema,
});

export const resendVerificationSchema = z.object({ email: emailSchema });

export const INVALID_RESET_TOKEN_MESSAGE = "This reset token is invalid or expired.";

export const resetTokenSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_-]{43}$/, INVALID_RESET_TOKEN_MESSAGE);

export const forgotPasswordFormSchema = z.object({ email: emailSchema });

export const forgotPasswordPayloadSchema = forgotPasswordFormSchema;

export const resetPasswordFormSchema = z
  .object({
    email: emailSchema,
    token: resetTokenSchema,
    newPassword: signupPasswordSchema,
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .superRefine((values, context) => {
    if (values.newPassword !== values.confirmPassword) {
      context.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Passwords do not match.",
      });
    }
  });

export const resetPasswordPayloadSchema = z.object({
  email: emailSchema,
  token: resetTokenSchema,
  newPassword: signupPasswordSchema,
});

export const twoFactorCodeFormSchema = z.object({ code: verificationCodeSchema });

export type SignupFormValues = z.infer<typeof signupFormSchema>;
export type SignupPayload = z.infer<typeof signupPayloadSchema>;
export type LoginFormValues = z.infer<typeof loginFormSchema>;
export type LoginPayload = z.infer<typeof loginFormSchema>;
export type VerifyEmailFormValues = z.infer<typeof verifyEmailFormSchema>;
export type VerifyEmailPayload = z.infer<typeof verifyEmailFormSchema>;
export type ResendVerificationPayload = z.infer<typeof resendVerificationSchema>;
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordFormSchema>;
export type ForgotPasswordPayload = z.infer<typeof forgotPasswordPayloadSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;
export type ResetPasswordPayload = z.infer<typeof resetPasswordPayloadSchema>;
export type TwoFactorCodeFormValues = z.infer<typeof twoFactorCodeFormSchema>;

export function toSignupPayload(values: SignupFormValues): SignupPayload {
  return signupPayloadSchema.parse({
    username: values.username,
    email: values.email,
    password: values.password,
  });
}

export function toLoginPayload(values: LoginFormValues): LoginPayload {
  return loginFormSchema.parse(values);
}

export function toVerifyEmailPayload(values: VerifyEmailFormValues): VerifyEmailPayload {
  return verifyEmailFormSchema.parse(values);
}

export function toForgotPasswordPayload(values: ForgotPasswordFormValues): ForgotPasswordPayload {
  return forgotPasswordPayloadSchema.parse(values);
}

export function toResetPasswordPayload(values: ResetPasswordFormValues): ResetPasswordPayload {
  return resetPasswordPayloadSchema.parse(values);
}

export function emailFromIdentifier(identifier: string): string | null {
  const parsed = emailSchema.safeParse(identifier);
  return parsed.success ? parsed.data : null;
}

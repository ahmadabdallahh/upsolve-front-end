import { z } from "zod";
import { preferenceSchema } from "@/lib/api/contracts";
import { emailSchema, loginPasswordSchema, usernameSchema, utf8ByteLength, verificationCodeSchema } from "@/features/auth/schemas";

const httpUrl = z
  .string()
  .trim()
  .max(300, "Use at most 300 characters.")
  .url("Link must be an http(s) URL.")
  .refine((value) => {
    try {
      return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }, "Link must be an http(s) URL.");

const optionalUrl = httpUrl.or(z.literal(""));
const codeforcesHandle = z
  .string()
  .trim()
  .min(3, "Enter at least 3 characters.")
  .max(24, "Use at most 24 characters.")
  .regex(/^[A-Za-z0-9_-]+$/, "Use letters, numbers, underscores, or hyphens.")
  .or(z.literal(""));

export const profileLinksFormSchema = z.object({
  website: optionalUrl,
  github: optionalUrl,
  linkedin: optionalUrl,
  twitter: optionalUrl,
  codeforces: optionalUrl,
});

export const profileFormSchema = z.object({
  username: usernameSchema,
  codeforcesHandle,
  displayName: z.string().trim().max(80, "Use at most 80 characters."),
  bio: z.string().trim().max(500, "Use at most 500 characters."),
  links: profileLinksFormSchema,
});

function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
}

export const preferencesFormSchema = preferenceSchema.extend({
  timezone: z
    .string()
    .trim()
    .min(1, "Enter a valid IANA timezone.")
    .max(64, "Enter a valid IANA timezone.")
    .refine(isValidTimeZone, "Enter a valid IANA timezone."),
});

export const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, "Password is required.").or(z.literal("")).optional(),
    newPassword: z.string().superRefine((password, context) => {
      const bytes = utf8ByteLength(password);
      if (bytes < 12 || bytes > 72) {
        context.addIssue({ code: "custom", message: "Password must be between 12 and 72 UTF-8 bytes." });
      }
    }),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .superRefine((values, context) => {
    if (values.newPassword !== values.confirmPassword) {
      context.addIssue({ code: "custom", path: ["confirmPassword"], message: "Passwords do not match." });
    }
  });

export const emailChangeFormSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required.").optional(),
});

export const emailConfirmFormSchema = z.object({
  code: verificationCodeSchema,
  password: z.string().min(1, "Password is required.").optional(),
});

export const deactivateFormSchema = z.object({ password: z.string().min(1, "Password is required.").optional() });
export const reactivateFormSchema = z.object({ email: emailSchema, password: loginPasswordSchema });
export const unlinkGoogleFormSchema = z.object({ password: z.string().min(1, "Password is required.") });
export const twoFactorPasswordFormSchema = z.object({ password: z.string().min(1, "Password is required.").optional() });
export const twoFactorConfirmFormSchema = z.object({ code: verificationCodeSchema });

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
const AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export type AvatarFileError = "fileType" | "fileSize";

export function validateAvatarFileKey(file: File): AvatarFileError | null {
  if (!AVATAR_TYPES.has(file.type)) return "fileType";
  if (file.size > AVATAR_MAX_BYTES) return "fileSize";
  return null;
}

export function validateAvatarFile(file: File): string | null {
  const error = validateAvatarFileKey(file);
  if (error === "fileType") return "Choose a JPEG, PNG, or WebP image.";
  if (error === "fileSize") return "Image must be 2 MB or smaller.";
  return null;
}

export type ProfileFormValues = z.infer<typeof profileFormSchema>;
export type PreferencesFormValues = z.infer<typeof preferencesFormSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordFormSchema>;
export type EmailChangeValues = z.infer<typeof emailChangeFormSchema>;
export type EmailConfirmValues = z.infer<typeof emailConfirmFormSchema>;
export type DeactivateValues = z.infer<typeof deactivateFormSchema>;
export type ReactivateValues = z.infer<typeof reactivateFormSchema>;
export type UnlinkGoogleValues = z.infer<typeof unlinkGoogleFormSchema>;
export type TwoFactorPasswordValues = z.infer<typeof twoFactorPasswordFormSchema>;
export type TwoFactorConfirmValues = z.infer<typeof twoFactorConfirmFormSchema>;

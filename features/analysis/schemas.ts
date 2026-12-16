import { z } from "zod";

export const codeforcesHandleSchema = z
  .string()
  .trim()
  .min(3, "Enter at least 3 characters.")
  .max(24, "Use at most 24 characters.")
  .regex(/^[A-Za-z0-9_-]+$/, "Use letters, numbers, underscores, or hyphens.");

export const handleFormSchema = z.object({
  codeforcesUsername: codeforcesHandleSchema,
});

export type HandleFormValues = z.infer<typeof handleFormSchema>;

import { z } from "zod";

export const uuidSchema = z.string().trim().uuid("Enter a valid UUID.");

export const adminUserSearchSchema = z.string().trim().max(100, "Use at most 100 characters.");

export function parseOptionalUuid(
  value: string,
): { ok: true; value: string } | { ok: false; error: string } {
  const trimmed = value.trim();
  if (!trimmed) return { ok: true, value: "" };
  const parsed = uuidSchema.safeParse(trimmed);
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Enter a valid UUID." };
  return { ok: true, value: parsed.data };
}

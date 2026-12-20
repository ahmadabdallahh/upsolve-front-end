/** Codes that need a user action or different input instead of an immediate retry. */
const NON_RETRYABLE_CODES = new Set([
  "AUTH_REQUIRED",
  "VALIDATION_ERROR",
  "IDEMPOTENCY_CONFLICT",
  "ANALYSIS_NOT_RETRYABLE",
  "ANALYSIS_CANCELLED",
  "AI_USER_BUDGET_EXCEEDED",
  "NOT_FOUND",
]);

/**
 * RATE_LIMITED can only be retried once the server supplies a Retry-After hint.
 * Unknown codes, network failures, and 5xx responses stay retryable.
 */
export function isRetryableCode(code: string, retryAfter?: string | null): boolean {
  if (code === "RATE_LIMITED") return Boolean(retryAfter);
  return !NON_RETRYABLE_CODES.has(code);
}

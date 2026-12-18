export type CallbackKind = "success" | "linked" | "two_factor" | "error";

export function callbackKind(status: string | undefined): CallbackKind {
  if (status === "success") return "success";
  if (status === "linked") return "linked";
  if (status === "two_factor") return "two_factor";
  return "error";
}

export const CALLBACK_COPY_KEYS: Record<CallbackKind, { title: string; body: string }> = {
  success: { title: "titleSuccess", body: "bodySuccess" },
  linked: { title: "titleLinked", body: "bodyLinked" },
  two_factor: { title: "titleTwoFactor", body: "bodyTwoFactor" },
  error: { title: "titleError", body: "bodyError" },
};

export const CALLBACK_ERROR_KEYS: Record<string, string> = {
  ACCOUNT_LINK_REQUIRED: "callbackLinkRequired",
  ACCOUNT_DEACTIVATED: "callbackDeactivated",
  EMAIL_VERIFICATION_REQUIRED: "callbackVerificationRequired",
  OAUTH_EMAIL_MISMATCH: "callbackMismatch",
  OAUTH_ACCOUNT_ALREADY_LINKED: "callbackAlreadyLinked",
  AUTH_REQUIRED: "callbackAuthRequired",
  BAD_REQUEST: "callbackBadRequest",
  RATE_LIMITED: "callbackRateLimited",
  OAUTH_FAILED: "callbackError",
};

// shortcut: callback has no intent param, so link-only codes pick the link-flow retry URL.
export const LINK_RETRY_CODES = new Set([
  "EMAIL_VERIFICATION_REQUIRED",
  "OAUTH_EMAIL_MISMATCH",
  "OAUTH_ACCOUNT_ALREADY_LINKED",
]);

export function callbackErrorKey(code: string | undefined): string {
  return (code && CALLBACK_ERROR_KEYS[code]) || "callbackGeneric";
}

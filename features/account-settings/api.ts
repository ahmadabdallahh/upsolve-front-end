import { z } from "zod";
import { apiFetch, ApiError, getCsrfToken } from "@/lib/api/client";
import { fetchBlob, json } from "@/lib/api/http";
import {
  authResponseSchema,
  googleAccountsResponseSchema,
  messageResponseSchema,
  preferencesResponseSchema,
  revokedResponseSchema,
  sessionsResponseSchema,
  usernameAvailabilitySchema,
  activityResponseSchema,
  unsubscribePreferencesSchema,
  type Preferences,
  type UnsubscribePreferences,
} from "@/lib/api/contracts";
import type { DeactivateValues, EmailChangeValues, EmailConfirmValues } from "./schemas";

export interface ProfileUpdate {
  username?: string;
  codeforcesHandle?: string | null;
  displayName?: string | null;
  bio?: string | null;
  links?: Record<string, string | null>;
}

export function checkUsernameAvailability(username: string, signal?: AbortSignal) {
  return apiFetch(
    `/users/username-available?username=${encodeURIComponent(username)}`,
    usernameAvailabilitySchema,
    { csrf: false, signal },
  );
}

export function updateProfile(payload: ProfileUpdate) {
  return apiFetch("/users/me", authResponseSchema, json("PATCH", payload));
}

export function getPreferences(signal?: AbortSignal) {
  return apiFetch("/users/me/preferences", preferencesResponseSchema, { csrf: false, signal });
}

export function updatePreferences(payload: Partial<Preferences>) {
  return apiFetch("/users/me/preferences", preferencesResponseSchema, json("PATCH", payload));
}

export function resetPreferences() {
  return apiFetch("/users/me/preferences", preferencesResponseSchema, { method: "DELETE" });
}

const unsubscribeValidationSchema = z.object({ valid: z.literal(true) });

export function validateUnsubscribe(
  token: string,
  signal?: AbortSignal,
): Promise<z.infer<typeof unsubscribeValidationSchema>> {
  return apiFetch("/preferences/unsubscribe", unsubscribeValidationSchema, {
    csrf: false,
    signal,
    headers: { "X-Unsubscribe-Token": token },
  });
}

export function confirmUnsubscribe(token: string): Promise<UnsubscribePreferences> {
  return apiFetch(
    "/preferences/unsubscribe",
    unsubscribePreferencesSchema,
    json("POST", { token }),
  );
}

export function uploadAvatar(file: File) {
  const body = new FormData();
  body.append("avatar", file);
  return apiFetch("/users/me/avatar", authResponseSchema, { method: "POST", body });
}

export function removeAvatar() {
  return apiFetch("/users/me/avatar", authResponseSchema, { method: "DELETE" });
}

export function listSessions(signal?: AbortSignal) {
  return apiFetch("/users/me/sessions", sessionsResponseSchema, { csrf: false, signal });
}

export function revokeOtherSessions() {
  return apiFetch("/users/me/sessions", revokedResponseSchema, { method: "DELETE" });
}

export function revokeSession(sessionId: string) {
  return apiFetch(`/users/me/sessions/${encodeURIComponent(sessionId)}`, z.void(), {
    method: "DELETE",
  });
}

export function listActivity(limit: number, cursor?: string, signal?: AbortSignal) {
  const query = new URLSearchParams({ limit: String(limit) });
  if (cursor) query.set("cursor", cursor);
  return apiFetch(`/users/me/activity?${query}`, activityResponseSchema, { csrf: false, signal });
}

export function requestEmailChange(payload: EmailChangeValues) {
  return apiFetch("/users/me/email", messageResponseSchema, json("POST", payload));
}

export function confirmEmailChange(payload: EmailConfirmValues) {
  return apiFetch("/users/me/email/confirm", authResponseSchema, json("POST", payload));
}

export function changePassword(payload: { currentPassword?: string; newPassword: string }) {
  return apiFetch("/users/me/password", z.void(), json("POST", payload));
}

export function listGoogleAccounts(signal?: AbortSignal) {
  return apiFetch("/users/me/oauth-accounts", googleAccountsResponseSchema, {
    csrf: false,
    signal,
  });
}

export function unlinkGoogle(password: string) {
  return apiFetch("/users/me/oauth-accounts/google", z.void(), json("DELETE", { password }));
}

export function deactivateAccount(payload: DeactivateValues) {
  return apiFetch("/users/me/deactivate", z.void(), json("POST", payload));
}

export function deleteAccount(payload: { password?: string }) {
  return apiFetch("/users/me", z.void(), json("DELETE", payload));
}

export function enableTwoFactor(payload: { password?: string }) {
  return apiFetch("/users/me/two-factor", messageResponseSchema, json("POST", payload));
}

export function confirmTwoFactor(payload: { code: string }) {
  return apiFetch("/users/me/two-factor/confirm", authResponseSchema, json("POST", payload));
}

export function disableTwoFactor(payload: { password?: string }) {
  return apiFetch("/users/me/two-factor", authResponseSchema, json("DELETE", payload));
}

export async function exportAccountData(format: "json" | "csv", password?: string): Promise<Blob> {
  const path = `/users/me/export?format=${format}`;
  const accept = format === "csv" ? "text/csv" : "application/json";
  const init = (token: string): RequestInit => {
    const request = json("POST", password ? { password } : {});
    return {
      ...request,
      headers: {
        ...(request.headers as Record<string, string>),
        "X-CSRF-Token": token,
      },
    };
  };
  try {
    return await fetchBlob(path, accept, init(await getCsrfToken()));
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== "CSRF_INVALID") throw error;
    return fetchBlob(path, accept, init(await getCsrfToken(true)));
  }
}

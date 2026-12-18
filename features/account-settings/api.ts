import { z } from "zod";
import { apiErrorFromResponse, apiFetch, apiUrl } from "@/lib/api/client";
import {
  authResponseSchema,
  googleAccountsResponseSchema,
  messageResponseSchema,
  preferencesResponseSchema,
  reactivateResponseSchema,
  revokedResponseSchema,
  sessionsResponseSchema,
  usernameAvailabilitySchema,
  activityResponseSchema,
  type Preferences,
} from "@/lib/api/contracts";
import type {
  DeactivateValues,
  EmailChangeValues,
  EmailConfirmValues,
  ReactivateValues,
} from "./schemas";

export interface ProfileUpdate {
  username?: string;
  codeforcesHandle?: string | null;
  displayName?: string | null;
  bio?: string | null;
  links?: Record<string, string | null>;
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export function checkUsernameAvailability(username: string) {
  return apiFetch(`/users/username-available?username=${encodeURIComponent(username)}`, usernameAvailabilitySchema, { csrf: false });
}

export function updateProfile(payload: ProfileUpdate) {
  return apiFetch("/users/me", authResponseSchema, json("PATCH", payload));
}

export function getPreferences() {
  return apiFetch("/users/me/preferences", preferencesResponseSchema, { csrf: false });
}

export function updatePreferences(payload: Partial<Preferences>) {
  return apiFetch("/users/me/preferences", preferencesResponseSchema, json("PATCH", payload));
}

export function resetPreferences() {
  return apiFetch("/users/me/preferences", preferencesResponseSchema, { method: "DELETE" });
}

export function uploadAvatar(file: File) {
  const body = new FormData();
  body.append("avatar", file);
  return apiFetch("/users/me/avatar", authResponseSchema, { method: "POST", body });
}

export function removeAvatar() {
  return apiFetch("/users/me/avatar", authResponseSchema, { method: "DELETE" });
}

export function listSessions() {
  return apiFetch("/users/me/sessions", sessionsResponseSchema, { csrf: false });
}

export function revokeOtherSessions() {
  return apiFetch("/users/me/sessions", revokedResponseSchema, { method: "DELETE" });
}

export function revokeSession(sessionId: string) {
  return apiFetch(`/users/me/sessions/${encodeURIComponent(sessionId)}`, z.void(), { method: "DELETE" });
}

export function listActivity(limit: number, cursor?: string) {
  const query = new URLSearchParams({ limit: String(limit) });
  if (cursor) query.set("cursor", cursor);
  return apiFetch(`/users/me/activity?${query}`, activityResponseSchema, { csrf: false });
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

export function listGoogleAccounts() {
  return apiFetch("/users/me/oauth-accounts", googleAccountsResponseSchema, { csrf: false });
}

export function unlinkGoogle(password: string) {
  return apiFetch("/users/me/oauth-accounts/google", z.void(), json("DELETE", { password }));
}

export function deactivateAccount(payload: DeactivateValues) {
  return apiFetch("/users/me/deactivate", z.void(), json("POST", payload));
}

export function reactivateAccount(payload: ReactivateValues) {
  return apiFetch("/auth/reactivate", reactivateResponseSchema, json("POST", payload));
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

export async function exportAccountData(format: "json" | "csv"): Promise<Blob> {
  const response = await fetch(apiUrl(`/users/me/export?format=${format}`), {
    headers: { Accept: format === "csv" ? "text/csv" : "application/json" },
    credentials: "include",
  });
  if (!response.ok) throw await apiErrorFromResponse(response);
  return response.blob();
}

import { z } from "zod";
import { ApiError, apiFetch, apiUrl } from "@/lib/api/client";
import {
  authResponseSchema,
  loginResponseSchema,
  meResponseSchema,
  messageResponseSchema,
  reactivateResponseSchema,
  type LoginResponse,
  type User,
} from "@/lib/api/contracts";
import type {
  ForgotPasswordPayload,
  LoginPayload,
  ResendVerificationPayload,
  ResetPasswordPayload,
  SignupPayload,
  TwoFactorCodeFormValues,
  VerifyEmailPayload,
} from "./schemas";

function jsonPost(body?: unknown): RequestInit {
  return {
    method: "POST",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  };
}

export async function getSessionUser(): Promise<User> {
  const response = await apiFetch("/users/me", meResponseSchema, { csrf: false });
  return { ...response.user, coachIds: response.coachIds };
}

export function signup(payload: SignupPayload) {
  return apiFetch("/auth/signup", messageResponseSchema, jsonPost(payload));
}

export function confirmEmail(payload: VerifyEmailPayload) {
  return apiFetch("/auth/email-verifications/confirm", messageResponseSchema, jsonPost(payload));
}

export function resendVerification(payload: ResendVerificationPayload) {
  return apiFetch("/auth/email-verifications/resend", messageResponseSchema, jsonPost(payload));
}

export function login(payload: LoginPayload): Promise<LoginResponse> {
  return apiFetch("/auth/login", loginResponseSchema, jsonPost(payload));
}

export function forgotPassword(payload: ForgotPasswordPayload) {
  return apiFetch("/auth/password/forgot", messageResponseSchema, jsonPost(payload));
}

export function resetPassword(payload: ResetPasswordPayload): Promise<void> {
  return apiFetch("/auth/password/reset", z.void(), jsonPost(payload));
}

export function googleLoginUrl(): string {
  return apiUrl("/auth/google");
}

export function googleLinkUrl(): string {
  return apiUrl("/auth/google/link");
}

export async function verifyTwoFactor(
  payload: TwoFactorCodeFormValues & { email: string; challengeToken: string },
): Promise<User> {
  const response = await apiFetch("/auth/login/two-factor", authResponseSchema, jsonPost(payload));
  return response.user;
}

export function resendTwoFactor(payload: { email: string; challengeToken: string }) {
  return apiFetch("/auth/login/two-factor/resend", messageResponseSchema, jsonPost(payload));
}

export async function logout(): Promise<void> {
  try {
    await apiFetch("/auth/logout", z.void(), jsonPost());
  } catch (error) {
    // An expired session has nothing left to log out; treat it as success.
    if (error instanceof ApiError && error.status === 401) return;
    throw error;
  }
}

export function reactivateAccount(payload: { email: string; password: string }) {
  return apiFetch("/auth/reactivate", reactivateResponseSchema, jsonPost(payload));
}

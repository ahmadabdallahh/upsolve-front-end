import { z } from "zod";
import { apiFetch } from "@/lib/api/client";
import {
  authResponseSchema,
  meResponseSchema,
  messageResponseSchema,
  type User,
} from "@/lib/api/contracts";
import type {
  LoginPayload,
  ResendVerificationPayload,
  SignupPayload,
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

export async function login(payload: LoginPayload): Promise<User> {
  const response = await apiFetch("/auth/login", authResponseSchema, jsonPost(payload));
  return response.user;
}

export function logout(): Promise<void> {
  return apiFetch("/auth/logout", z.void(), jsonPost());
}

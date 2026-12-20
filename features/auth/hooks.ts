"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ApiError, resetCsrfToken } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { getPreferences } from "@/features/account-settings/api";
import { applyPreferences, clearAccountPreferences, preferredLandingPath } from "@/lib/preferences";
import { currentPathWithSearch, loginPath } from "@/lib/return-to";
import type { User } from "@/lib/api/contracts";
import { broadcastLogout } from "@/components/providers";
import {
  confirmEmail,
  reactivateAccount,
  forgotPassword,
  getSessionUser,
  login,
  logout,
  resendTwoFactor,
  resendVerification,
  resetPassword,
  signup,
  verifyTwoFactor,
  verifyReactivateTwoFactor,
} from "./api";

function useCacheSessionUser() {
  const queryClient = useQueryClient();
  return (user: User) => {
    // A new session must not inherit cached data or a pre-login CSRF token from the previous identity.
    resetCsrfToken();
    queryClient.removeQueries();
    queryClient.setQueryData(queryKeys.session, user);
  };
}

export function useSessionQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.session,
    queryFn: ({ signal }) => getSessionUser(signal),
    enabled,
    retry: false,
    refetchOnWindowFocus: true,
  });
}

export type SessionState = "pending" | "signedIn" | "guest";

/**
 * Only a definitive 401 is a guest. A pending request or a non-auth failure is
 * unresolved: CTAs must stay neutral and inert instead of popping in as guest.
 */
export function sessionState(session: {
  isPending: boolean;
  isError: boolean;
  data?: unknown;
  error?: unknown;
}): SessionState {
  if (session.data) return "signedIn";
  if (session.isPending) return "pending";
  if (session.isError) {
    return session.error instanceof ApiError && session.error.status === 401 ? "guest" : "pending";
  }
  return "guest";
}

export function useLoginMutation() {
  const cacheSessionUser = useCacheSessionUser();
  return useMutation({
    mutationFn: login,
    onSuccess: (result) => {
      if ("user" in result) cacheSessionUser(result.user);
    },
  });
}

export function useVerifyTwoFactorMutation() {
  const cacheSessionUser = useCacheSessionUser();
  return useMutation({
    mutationFn: verifyTwoFactor,
    onSuccess: (user) => cacheSessionUser(user),
  });
}

export function useResendTwoFactorMutation() {
  return useMutation({ mutationFn: resendTwoFactor });
}

export function useSignupMutation() {
  return useMutation({ mutationFn: signup });
}

export function useVerifyEmailMutation() {
  return useMutation({ mutationFn: confirmEmail });
}

export function useResendVerificationMutation() {
  return useMutation({ mutationFn: resendVerification });
}

export function useForgotPasswordMutation() {
  return useMutation({ mutationFn: forgotPassword });
}

export function useResetPasswordMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resetPassword,
    onSuccess: () => {
      resetCsrfToken();
      queryClient.removeQueries();
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      resetCsrfToken();
      clearAccountPreferences();
      queryClient.removeQueries();
      broadcastLogout("manual");
    },
  });
}

export function useReactivateAccountMutation() {
  return useMutation({
    mutationFn: (payload: { email: string; password: string }) => reactivateAccount(payload),
  });
}

export function useVerifyReactivateTwoFactorMutation() {
  return useMutation({ mutationFn: verifyReactivateTwoFactor });
}

export function usePostLoginRoute() {
  const queryClient = useQueryClient();
  return async () => {
    try {
      const data = await queryClient.fetchQuery({
        queryKey: queryKeys.preferences,
        queryFn: ({ signal }) => getPreferences(signal),
        staleTime: 0,
      });
      applyPreferences(data.preferences);
      return data.preferences.defaultLandingPage === "settings" ? "/settings" : "/dashboard";
    } catch {
      return preferredLandingPath();
    }
  };
}

export function useSessionExpiredRedirect(error: unknown) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const expired = error instanceof ApiError && error.status === 401;
  useEffect(() => {
    if (!expired) return;
    resetCsrfToken();
    clearAccountPreferences();
    queryClient.removeQueries();
    broadcastLogout("expired");
    router.replace(loginPath(currentPathWithSearch(), "expired"));
  }, [expired, queryClient, router]);
  return expired;
}

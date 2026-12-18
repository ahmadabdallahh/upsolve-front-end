"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ApiError, resetCsrfToken } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import type { User } from "@/lib/api/contracts";
import {
  confirmEmail,
  forgotPassword,
  getSessionUser,
  login,
  logout,
  resendTwoFactor,
  resendVerification,
  resetPassword,
  signup,
  verifyTwoFactor,
} from "./api";

function useCacheSessionUser() {
  const queryClient = useQueryClient();
  return (user: User) => {
    queryClient.setQueryData(queryKeys.session, user);
    queryClient.invalidateQueries({ queryKey: ["analyses"] });
  };
}

export function useSessionQuery() {
  return useQuery({
    queryKey: queryKeys.session,
    queryFn: getSessionUser,
    retry: false,
  });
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
      queryClient.removeQueries({ queryKey: queryKeys.session });
      queryClient.removeQueries({ queryKey: ["analyses"] });
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      resetCsrfToken();
      queryClient.removeQueries({ queryKey: queryKeys.session });
      queryClient.removeQueries({ queryKey: ["analyses"] });
    },
  });
}

export function useSessionExpiredRedirect(error: unknown) {
  const router = useRouter();
  const { refetch } = useSessionQuery();
  const expired = error instanceof ApiError && error.status === 401;
  useEffect(() => {
    if (!expired) return;
    void refetch();
    router.replace("/login");
  }, [expired, refetch, router]);
  return expired;
}

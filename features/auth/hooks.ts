"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { resetCsrfToken } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import {
  confirmEmail,
  getSessionUser,
  login,
  logout,
  resendVerification,
  signup,
} from "./api";

export function useSessionQuery() {
  return useQuery({
    queryKey: queryKeys.session,
    queryFn: getSessionUser,
    retry: false,
  });
}

export function useLoginMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: login,
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.session, user);
      queryClient.invalidateQueries({ queryKey: ["analyses"] });
    },
  });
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

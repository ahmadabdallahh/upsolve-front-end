"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { resetCsrfToken } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import type { User } from "@/lib/api/contracts";
import {
  changePassword,
  checkUsernameAvailability,
  confirmEmailChange,
  confirmTwoFactor,
  deactivateAccount,
  disableTwoFactor,
  enableTwoFactor,
  getPreferences,
  listActivity,
  listGoogleAccounts,
  listSessions,
  reactivateAccount,
  removeAvatar,
  requestEmailChange,
  resetPreferences,
  revokeOtherSessions,
  revokeSession,
  unlinkGoogle,
  updatePreferences,
  updateProfile,
  uploadAvatar,
  type ProfileUpdate,
} from "./api";
import type { EmailChangeValues, EmailConfirmValues, ReactivateValues } from "./schemas";

function useSetSessionUser() {
  const queryClient = useQueryClient();
  return (user: User) => queryClient.setQueryData(queryKeys.session, user);
}

export function usePreferencesQuery() {
  return useQuery({ queryKey: queryKeys.preferences, queryFn: getPreferences });
}

export function useSessionsQuery() {
  return useQuery({ queryKey: queryKeys.sessions, queryFn: listSessions });
}

export function useGoogleAccountsQuery() {
  return useQuery({ queryKey: queryKeys.googleAccounts, queryFn: listGoogleAccounts });
}

export function useActivityQuery(limit = 20) {
  return useInfiniteQuery({
    queryKey: queryKeys.activity(),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => listActivity(limit, pageParam),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useUsernameAvailabilityQuery(username: string) {
  return useQuery({
    queryKey: ["account", "username-available", username],
    queryFn: () => checkUsernameAvailability(username),
    enabled: false,
    retry: false,
    staleTime: 0,
  });
}

export function useUpdateProfileMutation() {
  const setSessionUser = useSetSessionUser();
  return useMutation({
    mutationFn: (payload: ProfileUpdate) => updateProfile(payload),
    onSuccess: ({ user }) => setSessionUser(user),
  });
}

export function useUploadAvatarMutation() {
  const setSessionUser = useSetSessionUser();
  return useMutation({
    mutationFn: (file: File) => uploadAvatar(file),
    onSuccess: ({ user }) => setSessionUser(user),
  });
}

export function useRemoveAvatarMutation() {
  const setSessionUser = useSetSessionUser();
  return useMutation({
    mutationFn: removeAvatar,
    onSuccess: ({ user }) => setSessionUser(user),
  });
}

export function useUpdatePreferencesMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updatePreferences,
    onSuccess: ({ preferences }) => queryClient.setQueryData(queryKeys.preferences, { preferences }),
  });
}

export function useResetPreferencesMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resetPreferences,
    onSuccess: ({ preferences }) => queryClient.setQueryData(queryKeys.preferences, { preferences }),
  });
}

export function useRevokeOtherSessionsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: revokeOtherSessions,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.sessions }),
  });
}

export function useRevokeSessionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) => revokeSession(sessionId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.sessions }),
  });
}

export function useRequestEmailChangeMutation() {
  return useMutation({ mutationFn: (payload: EmailChangeValues) => requestEmailChange(payload) });
}

export function useConfirmEmailChangeMutation() {
  const setSessionUser = useSetSessionUser();
  return useMutation({
    mutationFn: (payload: EmailConfirmValues) => confirmEmailChange(payload),
    onSuccess: ({ user }) => setSessionUser(user),
  });
}

export function useChangePasswordMutation() {
  return useMutation({
    mutationFn: (payload: { currentPassword?: string; newPassword: string }) => changePassword(payload),
  });
}

export function useUnlinkGoogleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (password: string) => unlinkGoogle(password),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.googleAccounts }),
  });
}

export function useDeactivateMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deactivateAccount,
    onSuccess: () => {
      resetCsrfToken();
      queryClient.removeQueries({ queryKey: queryKeys.session });
      queryClient.removeQueries({ queryKey: ["account"] });
    },
  });
}

export function useReactivateMutation() {
  return useMutation({ mutationFn: (payload: ReactivateValues) => reactivateAccount(payload) });
}

export function useEnableTwoFactorMutation() {
  return useMutation({
    mutationFn: (payload: { password?: string }) => enableTwoFactor(payload),
  });
}

export function useConfirmTwoFactorMutation() {
  const setSessionUser = useSetSessionUser();
  return useMutation({
    mutationFn: (payload: { code: string }) => confirmTwoFactor(payload),
    onSuccess: ({ user }) => setSessionUser(user),
  });
}

export function useDisableTwoFactorMutation() {
  const setSessionUser = useSetSessionUser();
  return useMutation({
    mutationFn: (payload: { password?: string }) => disableTwoFactor(payload),
    onSuccess: ({ user }) => setSessionUser(user),
  });
}

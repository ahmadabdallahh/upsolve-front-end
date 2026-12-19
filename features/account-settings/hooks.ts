"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { resetCsrfToken } from "@/lib/api/client";
import { clearAccountPreferences } from "@/lib/preferences";
import { queryKeys } from "@/lib/api/query-keys";
import type { User } from "@/lib/api/contracts";
import {
  changePassword,
  deleteAccount,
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
import type { EmailChangeValues, EmailConfirmValues } from "./schemas";

function useSetSessionUser() {
  const queryClient = useQueryClient();
  return (user: User) => queryClient.setQueryData(queryKeys.session, user);
}

export function usePreferencesQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.preferences,
    queryFn: ({ signal }) => getPreferences(signal),
    enabled,
  });
}

export function useSessionsQuery() {
  return useQuery({ queryKey: queryKeys.sessions, queryFn: ({ signal }) => listSessions(signal) });
}

export function useGoogleAccountsQuery() {
  return useQuery({
    queryKey: queryKeys.googleAccounts,
    queryFn: ({ signal }) => listGoogleAccounts(signal),
  });
}

export function useActivityQuery(limit = 20) {
  return useInfiniteQuery({
    queryKey: queryKeys.activity(),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => listActivity(limit, pageParam, signal),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useUsernameAvailabilityQuery(username: string) {
  return useQuery({
    queryKey: ["account", "username-available", username],
    queryFn: ({ signal }) => checkUsernameAvailability(username, signal),
    enabled: false,
    retry: false,
    staleTime: 0,
  });
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();
  const setSessionUser = useSetSessionUser();
  return useMutation({
    mutationFn: (payload: ProfileUpdate) => updateProfile(payload),
    onSuccess: ({ user }) => {
      setSessionUser(user);
      queryClient.invalidateQueries({ queryKey: ["contests"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.trainingPlan });
    },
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
    onSuccess: ({ preferences }) =>
      queryClient.setQueryData(queryKeys.preferences, { preferences }),
  });
}

export function useResetPreferencesMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resetPreferences,
    onSuccess: ({ preferences }) =>
      queryClient.setQueryData(queryKeys.preferences, { preferences }),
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
    mutationFn: (payload: { currentPassword?: string; newPassword: string }) =>
      changePassword(payload),
  });
}

export function useUnlinkGoogleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (password: string) => unlinkGoogle(password),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.googleAccounts }),
  });
}

export function useDeleteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => {
      resetCsrfToken();
      clearAccountPreferences();
      queryClient.removeQueries();
    },
  });
}

export function useDeactivateMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deactivateAccount,
    onSuccess: () => {
      resetCsrfToken();
      clearAccountPreferences();
      queryClient.removeQueries();
    },
  });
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

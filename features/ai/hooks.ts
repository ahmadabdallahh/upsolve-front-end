"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AiProviderId } from "@/lib/api/contracts";
import { queryKeys } from "@/lib/api/query-keys";
import {
  deleteAiKey,
  getAiSettings,
  getAiUsage,
  saveAiKey,
  setAiPreference,
  type SaveAiKeyPayload,
} from "./api";

export function useAiSettingsQuery() {
  return useQuery({
    queryKey: queryKeys.aiSettings,
    queryFn: ({ signal }) => getAiSettings(signal),
    retry: false,
  });
}

export function useAiUsageQuery() {
  return useQuery({
    queryKey: queryKeys.aiUsage,
    queryFn: ({ signal }) => getAiUsage(signal),
    retry: false,
  });
}

export function useSaveAiKeyMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ provider, payload }: { provider: AiProviderId; payload: SaveAiKeyPayload }) =>
      saveAiKey(provider, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.aiSettings });
    },
  });
}

export function useDeleteAiKeyMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (provider: AiProviderId) => deleteAiKey(provider),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.aiSettings });
    },
  });
}

export function useSetAiPreferenceMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ provider, model }: { provider: AiProviderId; model: string }) =>
      setAiPreference(provider, model),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.aiSettings });
    },
  });
}

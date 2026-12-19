"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { TrainingPlanItemStatus } from "@/lib/api/contracts";
import { queryKeys } from "@/lib/api/query-keys";
import { getTrainingPlan, regenerateTrainingPlan, syncTrainingPlan, updateTrainingItem } from "./api";

export function useTrainingPlanQuery() {
  return useQuery({
    queryKey: queryKeys.trainingPlan,
    queryFn: getTrainingPlan,
    retry: false,
  });
}

export function useRegenerateTrainingPlanMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: regenerateTrainingPlan,
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.trainingPlan, data);
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.trainingPlan });
    },
  });
}

export function useSyncTrainingPlanMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: syncTrainingPlan,
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.trainingPlan, data);
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.trainingPlan });
    },
  });
}

export function useUpdateTrainingItemMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, status }: { itemId: string; status: Extract<TrainingPlanItemStatus, "done" | "skipped"> }) =>
      updateTrainingItem(itemId, status),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.trainingPlan, data);
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.trainingPlan });
    },
  });
}

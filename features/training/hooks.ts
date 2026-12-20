"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { TrainingPlanItemStatus, TrainingPlanResult } from "@/lib/api/contracts";
import { queryKeys } from "@/lib/api/query-keys";
import { track } from "@/lib/analytics";
import {
  getTrainingPlan,
  nextWeekTrainingPlan,
  regenerateTrainingPlan,
  syncTrainingPlan,
  updateTrainingItem,
} from "./api";

const planGenerations = new WeakMap<QueryClient, number>();

function beginPlanMutation(queryClient: QueryClient) {
  const generation = (planGenerations.get(queryClient) ?? 0) + 1;
  planGenerations.set(queryClient, generation);
  return { generation };
}

function isCurrentGeneration(queryClient: QueryClient, generation: number | undefined) {
  return generation !== undefined && (planGenerations.get(queryClient) ?? 0) === generation;
}

function applyPlanResult(queryClient: QueryClient, data: TrainingPlanResult, context: unknown) {
  const generation = (context as { generation?: number } | undefined)?.generation;
  // A stale response from an earlier mutation must not overwrite a newer plan.
  if (isCurrentGeneration(queryClient, generation)) {
    queryClient.setQueryData(queryKeys.trainingPlan, data);
  }
}

function settlePlanMutation(queryClient: QueryClient, context: unknown) {
  const generation = (context as { generation?: number } | undefined)?.generation;
  if (isCurrentGeneration(queryClient, generation)) {
    void queryClient.invalidateQueries({ queryKey: queryKeys.trainingPlan });
  }
}

export function useTrainingPlanQuery() {
  return useQuery({
    queryKey: queryKeys.trainingPlan,
    queryFn: ({ signal }) => getTrainingPlan(signal),
    retry: false,
  });
}

export function useRegenerateTrainingPlanMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: regenerateTrainingPlan,
    onMutate: () => beginPlanMutation(queryClient),
    onSuccess: (data, _variables, context) => {
      applyPlanResult(queryClient, data, context);
      track("plan_created", { source: "regenerate" });
    },
    onSettled: (_data, _error, _variables, context) => settlePlanMutation(queryClient, context),
  });
}

export function useNextWeekTrainingPlanMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: nextWeekTrainingPlan,
    onMutate: () => beginPlanMutation(queryClient),
    onSuccess: (data, _variables, context) => {
      applyPlanResult(queryClient, data, context);
      track("plan_created", { source: "next_week" });
    },
    onSettled: (_data, _error, _variables, context) => settlePlanMutation(queryClient, context),
  });
}

export function useSyncTrainingPlanMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: syncTrainingPlan,
    onMutate: () => beginPlanMutation(queryClient),
    onSuccess: (data, _variables, context) => applyPlanResult(queryClient, data, context),
    onSettled: (_data, _error, _variables, context) => settlePlanMutation(queryClient, context),
  });
}

export function useUpdateTrainingItemMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, status }: { itemId: string; status: TrainingPlanItemStatus }) =>
      updateTrainingItem(itemId, status),
    onMutate: () => beginPlanMutation(queryClient),
    onSuccess: (data, variables, context) => {
      applyPlanResult(queryClient, data, context);
      if (variables.status === "done") {
        track("training_item_completed", { itemId: variables.itemId });
      }
    },
    onSettled: (_data, _error, _variables, context) => settlePlanMutation(queryClient, context),
  });
}

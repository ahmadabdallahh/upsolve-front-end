import { apiFetch, LONG_REQUEST_TIMEOUT_MS } from "@/lib/api/client";
import {
  trainingPlanResultSchema,
  type TrainingPlanItem,
  type TrainingPlanItemStatus,
  type TrainingPlanResult,
} from "@/lib/api/contracts";

export function getTrainingPlan(signal?: AbortSignal): Promise<TrainingPlanResult> {
  return apiFetch("/training/plan", trainingPlanResultSchema, { csrf: false, signal });
}

export function regenerateTrainingPlan(): Promise<TrainingPlanResult> {
  return apiFetch("/training/plan/regenerate", trainingPlanResultSchema, {
    method: "POST",
    timeoutMs: LONG_REQUEST_TIMEOUT_MS,
  });
}

export function nextWeekTrainingPlan(): Promise<TrainingPlanResult> {
  return apiFetch("/training/plan/next-week", trainingPlanResultSchema, {
    method: "POST",
    timeoutMs: LONG_REQUEST_TIMEOUT_MS,
  });
}

export function syncTrainingPlan(): Promise<TrainingPlanResult> {
  return apiFetch("/training/plan/sync", trainingPlanResultSchema, {
    method: "POST",
    timeoutMs: LONG_REQUEST_TIMEOUT_MS,
  });
}

export function updateTrainingItem(
  itemId: string,
  status: TrainingPlanItemStatus,
): Promise<TrainingPlanResult> {
  return apiFetch(`/training/items/${encodeURIComponent(itemId)}`, trainingPlanResultSchema, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
}

export type { TrainingPlanItem };

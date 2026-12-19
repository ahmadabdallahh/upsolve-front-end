import { apiFetch } from "@/lib/api/client";
import {
  trainingPlanResultSchema,
  type TrainingPlanItem,
  type TrainingPlanItemStatus,
  type TrainingPlanResult,
} from "@/lib/api/contracts";

export function getTrainingPlan(): Promise<TrainingPlanResult> {
  return apiFetch("/training/plan", trainingPlanResultSchema, { csrf: false });
}

export function regenerateTrainingPlan(): Promise<TrainingPlanResult> {
  return apiFetch("/training/plan/regenerate", trainingPlanResultSchema, { method: "POST" });
}

export function syncTrainingPlan(): Promise<TrainingPlanResult> {
  return apiFetch("/training/plan/sync", trainingPlanResultSchema, { method: "POST" });
}

export function updateTrainingItem(
  itemId: string,
  status: Extract<TrainingPlanItemStatus, "done" | "skipped">,
): Promise<TrainingPlanResult> {
  return apiFetch(`/training/items/${encodeURIComponent(itemId)}`, trainingPlanResultSchema, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
}

export type { TrainingPlanItem };

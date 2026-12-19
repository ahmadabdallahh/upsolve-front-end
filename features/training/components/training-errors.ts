import type { useTranslations } from "next-intl";
import { ApiError } from "@/lib/api/client";
import { errorMessage } from "@/lib/utils";

type TrainingT = ReturnType<typeof useTranslations<"Training">>;

export interface ActionError {
  title?: string;
  description: string;
}

function isRateLimited(error: unknown) {
  return error instanceof ApiError && (error.code === "RATE_LIMITED" || error.status === 429);
}

function isAnalysisRequired(error: unknown) {
  return error instanceof ApiError && error.code === "TRAINING_ANALYSIS_REQUIRED";
}

export function loadErrorDescription(error: unknown, t: TrainingT) {
  return isRateLimited(error)
    ? t("errors.rateLimited")
    : errorMessage(error, t("errors.loadDescription"));
}

export function regenerateError(error: unknown, t: TrainingT): ActionError {
  if (isAnalysisRequired(error)) return { description: t("errors.analysisRequired") };
  if (isRateLimited(error)) return { description: t("errors.rateLimited") };
  return {
    title: t("errors.regenerateTitle"),
    description: errorMessage(error, t("errors.regenerateDescription")),
  };
}

export function itemUpdateError(error: unknown, t: TrainingT) {
  return isRateLimited(error) ? t("errors.rateLimited") : t("errors.itemUpdate");
}

export function syncError(error: unknown, t: TrainingT) {
  return isRateLimited(error)
    ? t("errors.rateLimited")
    : errorMessage(error, t("errors.syncDescription"));
}

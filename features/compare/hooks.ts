"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/api/query-keys";
import { compareAnalyses, getCompletedAnalyses } from "./api";

export function useCompletedAnalysesQuery() {
  return useQuery({
    queryKey: queryKeys.analysisCompareOptions,
    queryFn: getCompletedAnalyses,
    retry: false,
  });
}

export function useCompareAnalysesQuery(baseId: string, targetId: string) {
  return useQuery({
    queryKey: queryKeys.analysisCompare(baseId, targetId),
    queryFn: () => compareAnalyses(baseId, targetId),
    enabled: Boolean(baseId && targetId && baseId !== targetId),
    retry: false,
  });
}

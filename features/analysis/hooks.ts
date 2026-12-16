"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { getAnalysis, getAnalysisHistory } from "./api";
import { queryKeys } from "@/lib/api/query-keys";

export function useAnalysisHistory() {
  return useInfiniteQuery({
    queryKey: queryKeys.analysisHistory,
    queryFn: ({ pageParam }) => getAnalysisHistory(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useAnalysis(analysisId: string, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.analysis(analysisId),
    queryFn: () => getAnalysis(analysisId),
    enabled: (options.enabled ?? true) && Boolean(analysisId),
    refetchInterval(query) {
      const status = query.state.data?.status;
      return status === "pending" || status === "processing" ? 3_000 : false;
    },
  });
}

"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import type { AnalysisHistory } from "@/lib/api/contracts";
import { queryKeys } from "@/lib/api/query-keys";
import { deleteAnalysis, getAnalysis, getAnalysisHistory } from "./api";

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

export function useDeleteAnalysisMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (analysisId: string) => deleteAnalysis(analysisId),
    onSuccess: (_data, analysisId) => {
      queryClient.setQueryData<InfiniteData<AnalysisHistory>>(queryKeys.analysisHistory, (current) => {
        if (!current) return current;
        return {
          ...current,
          pages: current.pages.map((page) => ({
            ...page,
            analyses: page.analyses.filter((item) => item.id !== analysisId),
          })),
        };
      });
      queryClient.removeQueries({ queryKey: queryKeys.analysis(analysisId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analysisHistory });
    },
  });
}

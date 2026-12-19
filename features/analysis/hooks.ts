"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import type { AnalysisHistory } from "@/lib/api/contracts";
import { queryKeys } from "@/lib/api/query-keys";
import {
  bulkDeleteAnalyses,
  deleteAnalysis,
  getAnalysis,
  getAnalysisHistory,
  type AnalysisHistoryFilters,
} from "./api";

function normalizeFilters(filters: AnalysisHistoryFilters) {
  return {
    status: filters.status || undefined,
    handle: filters.handle?.trim() || undefined,
  };
}

export function useAnalysisHistory(filters: AnalysisHistoryFilters = {}) {
  const normalized = normalizeFilters(filters);
  return useInfiniteQuery({
    queryKey: [...queryKeys.analysisHistory, normalized] as const,
    queryFn: ({ pageParam }) => getAnalysisHistory(normalized, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useAnalysis(analysisId: string, options: { enabled?: boolean; pollInterval?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.analysis(analysisId),
    queryFn: () => getAnalysis(analysisId),
    enabled: (options.enabled ?? true) && Boolean(analysisId),
    refetchInterval(query) {
      if (options.pollInterval === false) return false;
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
      queryClient.setQueriesData<InfiniteData<AnalysisHistory>>(
        { queryKey: queryKeys.analysisHistory },
        (current) => {
          if (!current) return current;
          return {
            ...current,
            pages: current.pages.map((page) => ({
              ...page,
              analyses: page.analyses.filter((item) => item.id !== analysisId),
            })),
          };
        },
      );
      queryClient.removeQueries({ queryKey: queryKeys.analysis(analysisId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.analysisHistory });
    },
  });
}

export function useBulkDeleteAnalysesMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (analysisIds: string[]) => bulkDeleteAnalyses(analysisIds),
    onSuccess: ({ deletedIds }) => {
      const deleted = new Set(deletedIds);
      queryClient.setQueriesData<InfiniteData<AnalysisHistory>>(
        { queryKey: queryKeys.analysisHistory },
        (current) => {
          if (!current) return current;
          return {
            ...current,
            pages: current.pages.map((page) => ({
              ...page,
              analyses: page.analyses.filter((item) => !deleted.has(item.id)),
            })),
          };
        },
      );
      for (const analysisId of deletedIds) {
        queryClient.removeQueries({ queryKey: queryKeys.analysis(analysisId) });
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.analysisHistory });
    },
  });
}

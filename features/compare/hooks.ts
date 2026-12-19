"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/api/query-keys";
import { compareAnalyses, getCompletedAnalyses } from "./api";

export function useCompletedAnalysesQuery() {
  const query = useInfiniteQuery({
    queryKey: queryKeys.analysisCompareOptions,
    queryFn: ({ pageParam, signal }) => getCompletedAnalyses(pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    retry: false,
  });
  const analyses = query.data
    ? Array.from(
        new Map(
          query.data.pages.flatMap((page) => page.analyses).map((item) => [item.id, item]),
        ).values(),
      )
    : undefined;
  return {
    ...query,
    data: analyses ? { analyses, nextCursor: query.hasNextPage ? "more" : null } : undefined,
  };
}

export function useCompareAnalysesQuery(baseId: string, targetId: string) {
  return useQuery({
    queryKey: queryKeys.analysisCompare(baseId, targetId),
    queryFn: ({ signal }) => compareAnalyses(baseId, targetId, signal),
    enabled: Boolean(baseId && targetId && baseId !== targetId),
    retry: false,
  });
}

"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/api/query-keys";
import { getContest, listContests } from "./api";

export function useContestsQuery(handle: string | undefined, enabled = true) {
  return useInfiniteQuery({
    queryKey: queryKeys.contests(handle),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => listContests({ handle, limit: 20, cursor: pageParam }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled,
    retry: false,
  });
}

export function useContestQuery(contestId: number | string, handle: string | undefined) {
  return useQuery({
    queryKey: queryKeys.contest(String(contestId), handle),
    queryFn: () => getContest(contestId, handle),
    enabled: Boolean(contestId),
    retry: false,
  });
}

export { useSessionExpiredRedirect } from "@/features/auth/hooks";

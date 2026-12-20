"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/api/query-keys";
import { getContest, listContests, listIcpcContests } from "./api";

export function useContestsQuery(handle: string | undefined, enabled = true) {
  return useInfiniteQuery({
    queryKey: queryKeys.contests(handle),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      listContests({ handle, limit: 20, cursor: pageParam }, signal),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled,
    retry: false,
  });
}

export function useContestQuery(contestId: number | string, handle: string | undefined) {
  return useQuery({
    queryKey: queryKeys.contest(String(contestId), handle),
    queryFn: ({ signal }) => getContest(contestId, handle, signal),
    enabled: Boolean(contestId),
    retry: false,
  });
}

export function useIcpcContestsQuery() {
  return useQuery({
    queryKey: queryKeys.icpcContests,
    queryFn: ({ signal }) => listIcpcContests(signal),
    retry: false,
  });
}

export { useSessionExpiredRedirect } from "@/features/auth/hooks";

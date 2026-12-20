import { apiFetch, CONTEST_REQUEST_TIMEOUT_MS } from "@/lib/api/client";
import { queryString } from "@/lib/api/http";
import {
  contestDetailResponseSchema,
  contestsResponseSchema,
  icpcContestsResponseSchema,
  type ContestDetail,
  type ContestSummary,
  type IcpcContest,
} from "@/lib/api/contracts";

export interface ContestListParams {
  handle?: string;
  limit?: number;
  cursor?: string;
}

export function listContests(
  params: ContestListParams = {},
  signal?: AbortSignal,
): Promise<{ handle: string; contests: ContestSummary[]; nextCursor: string | null }> {
  return apiFetch(`/contests${queryString({ ...params })}`, contestsResponseSchema, {
    csrf: false,
    signal,
    timeoutMs: CONTEST_REQUEST_TIMEOUT_MS,
  });
}

export function listIcpcContests(signal?: AbortSignal): Promise<{ contests: IcpcContest[] }> {
  return apiFetch("/contests/icpc", icpcContestsResponseSchema, {
    csrf: false,
    signal,
    timeoutMs: CONTEST_REQUEST_TIMEOUT_MS,
  });
}

export function getContest(
  contestId: number | string,
  handle?: string,
  signal?: AbortSignal,
): Promise<{ handle: string; contest: ContestDetail }> {
  return apiFetch(
    `/contests/${encodeURIComponent(String(contestId))}${queryString({ handle })}`,
    contestDetailResponseSchema,
    { csrf: false, signal, timeoutMs: CONTEST_REQUEST_TIMEOUT_MS },
  );
}

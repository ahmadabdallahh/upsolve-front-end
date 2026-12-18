import { apiFetch } from "@/lib/api/client";
import {
  contestDetailResponseSchema,
  contestsResponseSchema,
  type ContestDetail,
  type ContestSummary,
} from "@/lib/api/contracts";

export interface ContestListParams {
  handle?: string;
  limit?: number;
  cursor?: string;
}

function queryString(params: ContestListParams) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `?${text}` : "";
}

export function listContests(
  params: ContestListParams = {},
): Promise<{ handle: string; contests: ContestSummary[]; nextCursor: string | null }> {
  return apiFetch(`/contests${queryString(params)}`, contestsResponseSchema, { csrf: false });
}

export function getContest(
  contestId: number | string,
  handle?: string,
): Promise<{ handle: string; contest: ContestDetail }> {
  return apiFetch(
    `/contests/${encodeURIComponent(String(contestId))}${queryString({ handle })}`,
    contestDetailResponseSchema,
    { csrf: false },
  );
}

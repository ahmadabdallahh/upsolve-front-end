import { apiFetch } from "@/lib/api/client";
import {
  analysisStatusResponseSchema,
  coachStudentAnalysesResponseSchema,
  coachStudentAnalysisResponseSchema,
  coachStudentResponseSchema,
  coachStudentsResponseSchema,
  contestsResponseSchema,
  type Analysis,
  type AnalysisHistoryItem,
  type AnalysisStatusView,
  type ContestSummary,
  type PublicProfile,
} from "@/lib/api/contracts";
import { fetchExport, queryString, type ScopedExportFormat } from "./request";
import { stepUpHeaders } from "./step-up";

export function listCoachStudents(
  params: { limit?: number; cursor?: string } = {},
): Promise<{ students: PublicProfile[]; nextCursor: string | null }> {
  return apiFetch(`/coach/students${queryString({ ...params })}`, coachStudentsResponseSchema, {
    csrf: false,
    headers: stepUpHeaders(),
  });
}

export function getCoachStudent(studentId: string): Promise<{ student: PublicProfile }> {
  return apiFetch(`/coach/students/${encodeURIComponent(studentId)}`, coachStudentResponseSchema, {
    csrf: false,
    headers: stepUpHeaders(),
  });
}

export function listCoachStudentAnalyses(
  studentId: string,
  params: { limit?: number; cursor?: string } = {},
): Promise<{ analyses: AnalysisHistoryItem[]; nextCursor: string | null }> {
  return apiFetch(
    `/coach/students/${encodeURIComponent(studentId)}/analyses${queryString({ ...params })}`,
    coachStudentAnalysesResponseSchema,
    { csrf: false, headers: stepUpHeaders() },
  );
}

export function getCoachStudentAnalysis(
  studentId: string,
  analysisId: string,
): Promise<{ analysis: Analysis }> {
  return apiFetch(
    `/coach/students/${encodeURIComponent(studentId)}/analyses/${encodeURIComponent(analysisId)}`,
    coachStudentAnalysisResponseSchema,
    { csrf: false, headers: stepUpHeaders() },
  );
}

export function getCoachStudentAnalysisStatus(
  studentId: string,
  analysisId: string,
): Promise<{ analysis: AnalysisStatusView }> {
  return apiFetch(
    `/coach/students/${encodeURIComponent(studentId)}/analyses/${encodeURIComponent(analysisId)}/status`,
    analysisStatusResponseSchema,
    { csrf: false, headers: stepUpHeaders() },
  );
}

export function fetchCoachAnalysisExport(
  studentId: string,
  analysisId: string,
  format: ScopedExportFormat,
): Promise<Blob> {
  return fetchExport(
    `/coach/students/${encodeURIComponent(studentId)}/analyses/${encodeURIComponent(analysisId)}/export`,
    format,
    stepUpHeaders(),
  );
}

export function listCoachContests(
  handle: string | null | undefined,
  params: { limit?: number; cursor?: string } = {},
): Promise<{ handle: string; contests: ContestSummary[]; nextCursor: string | null }> {
  return apiFetch(
    `/contests${queryString({ handle: handle ?? undefined, ...params })}`,
    contestsResponseSchema,
    { csrf: false },
  );
}

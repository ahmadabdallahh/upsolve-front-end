import { z } from "zod";
import { apiErrorFromResponse, apiFetch, apiUrl } from "@/lib/api/client";
import {
  adminAnalysesResponseSchema,
  adminAnalysisResponseSchema,
  adminCoachLinkStudentsResponseSchema,
  adminUserDetailResponseSchema,
  adminUserResponseSchema,
  adminUsersResponseSchema,
  analysisStatusResponseSchema,
  analysisVisualizationsSchema,
  auditEventsResponseSchema,
  coachLinkResponseSchema,
  coachStudentAnalysesResponseSchema,
  coachStudentAnalysisResponseSchema,
  coachStudentResponseSchema,
  coachStudentsResponseSchema,
  coachesResponseSchema,
  contestsResponseSchema,
  revokeUserSessionsResponseSchema,
  type AdminAnalysis,
  type AdminAnalysisSummary,
  type AdminUser,
  type AdminUserDetail,
  type Analysis,
  type AnalysisHistoryItem,
  type AnalysisStatusView,
  type AnalysisVisualizations,
  type AuditAction,
  type AuditEvent,
  type CoachLinkStudent,
  type CoachStudentLink,
  type ContestSummary,
  type PublicProfile,
  type UserRole,
} from "@/lib/api/contracts";

function queryString(params: Record<string, string | number | undefined | null>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `?${text}` : "";
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

async function fetchExport(path: string, format: "markdown" | "csv"): Promise<Blob> {
  const response = await fetch(apiUrl(`${path}?format=${format}`), {
    headers: { Accept: format === "csv" ? "text/csv" : "text/markdown" },
    credentials: "include",
  });
  if (!response.ok) throw await apiErrorFromResponse(response);
  return response.blob();
}

export function getMyCoaches(): Promise<{ coaches: PublicProfile[] }> {
  return apiFetch("/users/me/coaches", coachesResponseSchema, { csrf: false });
}

export interface AdminUsersQuery {
  query?: string;
  role?: UserRole | "";
  status?: "active" | "deactivated" | "";
  limit?: number;
  cursor?: string;
}

export function listAdminUsers(params: AdminUsersQuery = {}): Promise<{ users: AdminUser[]; nextCursor: string | null }> {
  return apiFetch(`/admin/users${queryString({ ...params })}`, adminUsersResponseSchema, { csrf: false });
}

export function getAdminUser(userId: string): Promise<{ user: AdminUserDetail }> {
  return apiFetch(`/admin/users/${encodeURIComponent(userId)}`, adminUserDetailResponseSchema, { csrf: false });
}

export function updateAdminUserRole(userId: string, role: UserRole): Promise<{ user: AdminUser }> {
  return apiFetch(`/admin/users/${encodeURIComponent(userId)}/role`, adminUserResponseSchema, json("PATCH", { role }));
}

export function deactivateAdminUser(userId: string): Promise<{ user: AdminUser }> {
  return apiFetch(`/admin/users/${encodeURIComponent(userId)}/deactivate`, adminUserResponseSchema, { method: "POST" });
}

export function reactivateAdminUser(userId: string): Promise<{ user: AdminUser }> {
  return apiFetch(`/admin/users/${encodeURIComponent(userId)}/reactivate`, adminUserResponseSchema, { method: "POST" });
}

export function revokeAdminUserSessions(userId: string): Promise<{ userId: string; revokedSessions: number }> {
  return apiFetch(`/admin/users/${encodeURIComponent(userId)}/sessions`, revokeUserSessionsResponseSchema, {
    method: "DELETE",
  });
}

export function listAdminCoachStudents(
  coachId: string,
  params: { limit?: number; cursor?: string } = {},
): Promise<{ coachId: string; students: CoachLinkStudent[]; nextCursor: string | null }> {
  return apiFetch(
    `/admin/coaches/${encodeURIComponent(coachId)}/students${queryString({ ...params })}`,
    adminCoachLinkStudentsResponseSchema,
    { csrf: false },
  );
}

export function assignCoachStudent(coachId: string, studentId: string): Promise<{ link: CoachStudentLink }> {
  return apiFetch(
    `/admin/coaches/${encodeURIComponent(coachId)}/students/${encodeURIComponent(studentId)}`,
    coachLinkResponseSchema,
    { method: "PUT" },
  );
}

export function removeCoachStudent(coachId: string, studentId: string): Promise<void> {
  return apiFetch(
    `/admin/coaches/${encodeURIComponent(coachId)}/students/${encodeURIComponent(studentId)}`,
    z.void(),
    { method: "DELETE" },
  );
}

export interface AdminAnalysesQuery {
  userId?: string;
  status?: AdminAnalysisSummary["status"] | "";
  limit?: number;
  cursor?: string;
}

export function listAdminAnalyses(
  params: AdminAnalysesQuery = {},
): Promise<{ analyses: AdminAnalysisSummary[]; nextCursor: string | null }> {
  return apiFetch(`/admin/analyses${queryString({ ...params })}`, adminAnalysesResponseSchema, { csrf: false });
}

export function getAdminAnalysis(analysisId: string): Promise<{ analysis: AdminAnalysis }> {
  return apiFetch(`/admin/analyses/${encodeURIComponent(analysisId)}`, adminAnalysisResponseSchema, { csrf: false });
}

export function getAdminAnalysisStatus(analysisId: string): Promise<{ analysis: AnalysisStatusView }> {
  return apiFetch(`/admin/analyses/${encodeURIComponent(analysisId)}/status`, analysisStatusResponseSchema, {
    csrf: false,
  });
}

export function getAdminAnalysisVisualizations(analysisId: string): Promise<AnalysisVisualizations> {
  return apiFetch(
    `/admin/analyses/${encodeURIComponent(analysisId)}/visualizations`,
    analysisVisualizationsSchema,
    { csrf: false },
  );
}

export function fetchAdminAnalysisExport(analysisId: string, format: "markdown" | "csv"): Promise<Blob> {
  return fetchExport(`/admin/analyses/${encodeURIComponent(analysisId)}/export`, format);
}

export interface AdminAuditQuery {
  actorUserId?: string;
  targetUserId?: string;
  action?: AuditAction | "";
  limit?: number;
  cursor?: string;
}

export function listAdminAuditEvents(
  params: AdminAuditQuery = {},
): Promise<{ events: AuditEvent[]; nextCursor: string | null }> {
  return apiFetch(`/admin/audit-events${queryString({ ...params })}`, auditEventsResponseSchema, { csrf: false });
}

export function listCoachStudents(
  params: { limit?: number; cursor?: string } = {},
): Promise<{ students: PublicProfile[]; nextCursor: string | null }> {
  return apiFetch(`/coach/students${queryString({ ...params })}`, coachStudentsResponseSchema, { csrf: false });
}

export function getCoachStudent(studentId: string): Promise<{ student: PublicProfile }> {
  return apiFetch(`/coach/students/${encodeURIComponent(studentId)}`, coachStudentResponseSchema, { csrf: false });
}

export function listCoachStudentAnalyses(
  studentId: string,
  params: { limit?: number; cursor?: string } = {},
): Promise<{ analyses: AnalysisHistoryItem[]; nextCursor: string | null }> {
  return apiFetch(
    `/coach/students/${encodeURIComponent(studentId)}/analyses${queryString({ ...params })}`,
    coachStudentAnalysesResponseSchema,
    { csrf: false },
  );
}

export function getCoachStudentAnalysis(
  studentId: string,
  analysisId: string,
): Promise<{ analysis: Analysis }> {
  return apiFetch(
    `/coach/students/${encodeURIComponent(studentId)}/analyses/${encodeURIComponent(analysisId)}`,
    coachStudentAnalysisResponseSchema,
    { csrf: false },
  );
}

export function getCoachStudentAnalysisStatus(
  studentId: string,
  analysisId: string,
): Promise<{ analysis: AnalysisStatusView }> {
  return apiFetch(
    `/coach/students/${encodeURIComponent(studentId)}/analyses/${encodeURIComponent(analysisId)}/status`,
    analysisStatusResponseSchema,
    { csrf: false },
  );
}

export function getCoachStudentAnalysisVisualizations(
  studentId: string,
  analysisId: string,
): Promise<AnalysisVisualizations> {
  return apiFetch(
    `/coach/students/${encodeURIComponent(studentId)}/analyses/${encodeURIComponent(analysisId)}/visualizations`,
    analysisVisualizationsSchema,
    { csrf: false },
  );
}

export function fetchCoachAnalysisExport(
  studentId: string,
  analysisId: string,
  format: "markdown" | "csv",
): Promise<Blob> {
  return fetchExport(
    `/coach/students/${encodeURIComponent(studentId)}/analyses/${encodeURIComponent(analysisId)}/export`,
    format,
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

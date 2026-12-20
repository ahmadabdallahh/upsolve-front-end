import { z } from "zod";
import { apiFetch } from "@/lib/api/client";
import {
  adminAnalysesResponseSchema,
  adminAnalysisResponseSchema,
  adminCoachLinkStudentsResponseSchema,
  adminUserDetailResponseSchema,
  adminUserResponseSchema,
  adminUsersResponseSchema,
  analysisStatusResponseSchema,
  auditEventsResponseSchema,
  coachLinkResponseSchema,
  coachesResponseSchema,
  revokeUserSessionsResponseSchema,
  type AdminAnalysis,
  type AdminAnalysisSummary,
  type AdminUser,
  type AdminUsersQuery,
  type AdminAnalysesQuery,
  type AdminAuditQuery,
  type AdminUserDetail,
  type AnalysisStatusView,
  type AuditEvent,
  type CoachLinkStudent,
  type CoachStudentLink,
  type PublicProfile,
  type UserRole,
} from "@/lib/api/contracts";
import { fetchExport, json, queryString, type ScopedExportFormat } from "./request";
import { adminStepUpBody, stepUpHeaders } from "./step-up";
export type { AdminUsersQuery, AdminAnalysesQuery, AdminAuditQuery };

export {
  fetchCoachAnalysisExport,
  getCoachStudent,
  getCoachStudentAnalysis,
  getCoachStudentAnalysisStatus,
  listCoachContests,
  listCoachStudentAnalyses,
  listCoachStudents,
} from "./coach-api";

export function getMyCoaches(): Promise<{ coaches: PublicProfile[] }> {
  return apiFetch("/users/me/coaches", coachesResponseSchema, { csrf: false });
}

export function listAdminUsers(
  params: AdminUsersQuery = {},
): Promise<{ users: AdminUser[]; nextCursor: string | null }> {
  return apiFetch(`/admin/users${queryString({ ...params })}`, adminUsersResponseSchema, {
    csrf: false,
    headers: stepUpHeaders(),
  });
}

export function getAdminUser(userId: string): Promise<{ user: AdminUserDetail }> {
  return apiFetch(`/admin/users/${encodeURIComponent(userId)}`, adminUserDetailResponseSchema, {
    csrf: false,
    headers: stepUpHeaders(),
  });
}

export function updateAdminUserRole(userId: string, role: UserRole): Promise<{ user: AdminUser }> {
  return apiFetch(
    `/admin/users/${encodeURIComponent(userId)}/role`,
    adminUserResponseSchema,
    json("PATCH", { role, ...adminStepUpBody() }),
  );
}

export function deactivateAdminUser(userId: string): Promise<{ user: AdminUser }> {
  return apiFetch(
    `/admin/users/${encodeURIComponent(userId)}/deactivate`,
    adminUserResponseSchema,
    json("POST", adminStepUpBody()),
  );
}

export function reactivateAdminUser(userId: string): Promise<{ user: AdminUser }> {
  return apiFetch(
    `/admin/users/${encodeURIComponent(userId)}/reactivate`,
    adminUserResponseSchema,
    json("POST", adminStepUpBody()),
  );
}

export function revokeAdminUserSessions(
  userId: string,
): Promise<{ userId: string; revokedSessions: number }> {
  return apiFetch(
    `/admin/users/${encodeURIComponent(userId)}/sessions`,
    revokeUserSessionsResponseSchema,
    json("DELETE", adminStepUpBody()),
  );
}

export function listAdminCoachStudents(
  coachId: string,
  params: { limit?: number; cursor?: string } = {},
): Promise<{ coachId: string; students: CoachLinkStudent[]; nextCursor: string | null }> {
  return apiFetch(
    `/admin/coaches/${encodeURIComponent(coachId)}/students${queryString({ ...params })}`,
    adminCoachLinkStudentsResponseSchema,
    { csrf: false, headers: stepUpHeaders() },
  );
}

export function assignCoachStudent(
  coachId: string,
  studentId: string,
): Promise<{ link: CoachStudentLink }> {
  return apiFetch(
    `/admin/coaches/${encodeURIComponent(coachId)}/students/${encodeURIComponent(studentId)}`,
    coachLinkResponseSchema,
    json("PUT", adminStepUpBody()),
  );
}

export function removeCoachStudent(coachId: string, studentId: string): Promise<void> {
  return apiFetch(
    `/admin/coaches/${encodeURIComponent(coachId)}/students/${encodeURIComponent(studentId)}`,
    z.void(),
    json("DELETE", adminStepUpBody()),
  );
}

export function listAdminAnalyses(
  params: AdminAnalysesQuery = {},
): Promise<{ analyses: AdminAnalysisSummary[]; nextCursor: string | null }> {
  return apiFetch(`/admin/analyses${queryString({ ...params })}`, adminAnalysesResponseSchema, {
    csrf: false,
    headers: stepUpHeaders(),
  });
}

export function getAdminAnalysis(analysisId: string): Promise<{ analysis: AdminAnalysis }> {
  return apiFetch(
    `/admin/analyses/${encodeURIComponent(analysisId)}`,
    adminAnalysisResponseSchema,
    { csrf: false, headers: stepUpHeaders() },
  );
}

export function getAdminAnalysisStatus(
  analysisId: string,
): Promise<{ analysis: AnalysisStatusView }> {
  return apiFetch(
    `/admin/analyses/${encodeURIComponent(analysisId)}/status`,
    analysisStatusResponseSchema,
    {
      csrf: false,
      headers: stepUpHeaders(),
    },
  );
}

export function fetchAdminAnalysisExport(
  analysisId: string,
  format: ScopedExportFormat,
): Promise<Blob> {
  return fetchExport(
    `/admin/analyses/${encodeURIComponent(analysisId)}/export`,
    format,
    stepUpHeaders(),
  );
}

export function listAdminAuditEvents(
  params: AdminAuditQuery = {},
): Promise<{ events: AuditEvent[]; nextCursor: string | null }> {
  return apiFetch(`/admin/audit-events${queryString({ ...params })}`, auditEventsResponseSchema, {
    csrf: false,
    headers: stepUpHeaders(),
  });
}

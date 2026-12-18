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
  analysisVisualizationsSchema,
  auditEventsResponseSchema,
  coachLinkResponseSchema,
  coachesResponseSchema,
  revokeUserSessionsResponseSchema,
  type AdminAnalysis,
  type AdminAnalysisSummary,
  type AdminUser,
  type AdminUserDetail,
  type AnalysisStatusView,
  type AnalysisVisualizations,
  type AuditAction,
  type AuditEvent,
  type CoachLinkStudent,
  type CoachStudentLink,
  type PublicProfile,
  type UserRole,
} from "@/lib/api/contracts";
import { fetchExport, json, queryString, type ScopedExportFormat } from "./request";

export {
  fetchCoachAnalysisExport,
  getCoachStudent,
  getCoachStudentAnalysis,
  getCoachStudentAnalysisStatus,
  getCoachStudentAnalysisVisualizations,
  listCoachContests,
  listCoachStudentAnalyses,
  listCoachStudents,
} from "./coach-api";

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

export function fetchAdminAnalysisExport(analysisId: string, format: ScopedExportFormat): Promise<Blob> {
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

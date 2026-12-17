"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import type { AdminAnalysisSummary, AuditAction, UserRole } from "@/lib/api/contracts";
import { useSessionQuery } from "@/features/auth/hooks";
import {
  assignCoachStudent,
  deactivateAdminUser,
  getAdminAnalysis,
  getAdminAnalysisStatus,
  getAdminUser,
  getCoachStudent,
  getCoachStudentAnalysis,
  getCoachStudentAnalysisStatus,
  getMyCoaches,
  listAdminAnalyses,
  listAdminAuditEvents,
  listAdminCoachStudents,
  listAdminUsers,
  listCoachContests,
  listCoachStudentAnalyses,
  listCoachStudents,
  reactivateAdminUser,
  removeCoachStudent,
  revokeAdminUserSessions,
  updateAdminUserRole,
  type AdminAnalysesQuery,
  type AdminAuditQuery,
  type AdminUsersQuery,
} from "./api";

export function useMyCoachesQuery() {
  return useQuery({ queryKey: queryKeys.myCoaches, queryFn: getMyCoaches, retry: false });
}

export function useSessionExpiredRedirect(error: unknown) {
  const router = useRouter();
  const { refetch } = useSessionQuery();
  const expired = error instanceof ApiError && error.status === 401;
  useEffect(() => {
    if (!expired) return;
    void refetch();
    router.replace("/login");
  }, [expired, refetch, router]);
  return expired;
}

export function useAdminUsersInfiniteQuery(filters: Omit<AdminUsersQuery, "cursor" | "limit">) {
  return useInfiniteQuery({
    queryKey: queryKeys.adminUsers(filters),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => listAdminUsers({ ...filters, limit: 20, cursor: pageParam }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useAdminUserOptionsQuery(role: UserRole) {
  return useInfiniteQuery({
    queryKey: queryKeys.adminUsers({ role, status: "active", limit: 50, options: true }),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      listAdminUsers({ role, status: "active", limit: 50, cursor: pageParam }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useAdminUserQuery(userId: string) {
  return useQuery({
    queryKey: queryKeys.adminUser(userId),
    queryFn: () => getAdminUser(userId),
    enabled: Boolean(userId),
  });
}

function useInvalidateAdminUser(userId?: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    if (userId) void queryClient.invalidateQueries({ queryKey: queryKeys.adminUser(userId) });
    void queryClient.invalidateQueries({ queryKey: ["admin", "coaches"] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "audit-events"] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.session });
  };
}

export function useUpdateRoleMutation(userId?: string) {
  const invalidate = useInvalidateAdminUser(userId);
  return useMutation({
    mutationFn: (role: UserRole) => updateAdminUserRole(userId ?? "", role),
    onSuccess: invalidate,
  });
}

export function useDeactivateUserMutation(userId?: string) {
  const invalidate = useInvalidateAdminUser(userId);
  return useMutation({
    mutationFn: () => deactivateAdminUser(userId ?? ""),
    onSuccess: invalidate,
  });
}

export function useReactivateUserMutation(userId?: string) {
  const invalidate = useInvalidateAdminUser(userId);
  return useMutation({
    mutationFn: () => reactivateAdminUser(userId ?? ""),
    onSuccess: invalidate,
  });
}

export function useRevokeUserSessionsMutation(userId?: string) {
  const invalidate = useInvalidateAdminUser(userId);
  return useMutation({
    mutationFn: () => revokeAdminUserSessions(userId ?? ""),
    onSuccess: invalidate,
  });
}

export function useAdminCoachStudentsQuery(coachId: string) {
  return useInfiniteQuery({
    queryKey: queryKeys.adminCoachLinks(coachId),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => listAdminCoachStudents(coachId, { limit: 20, cursor: pageParam }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(coachId),
  });
}

function useInvalidateCoachLinks(coachId: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "coaches", coachId] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "audit-events"] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.myCoaches });
  };
}

export function useAssignCoachStudentMutation(coachId: string) {
  const invalidate = useInvalidateCoachLinks(coachId);
  return useMutation({
    mutationFn: (studentId: string) => assignCoachStudent(coachId, studentId),
    onSuccess: invalidate,
  });
}

export function useRemoveCoachStudentMutation(coachId: string) {
  const invalidate = useInvalidateCoachLinks(coachId);
  return useMutation({
    mutationFn: (studentId: string) => removeCoachStudent(coachId, studentId),
    onSuccess: invalidate,
  });
}

export function useAdminAnalysesQuery(filters: Omit<AdminAnalysesQuery, "cursor" | "limit">) {
  return useInfiniteQuery({
    queryKey: queryKeys.adminAnalyses(filters),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => listAdminAnalyses({ ...filters, limit: 20, cursor: pageParam }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useAdminAnalysisQuery(analysisId: string) {
  return useQuery({
    queryKey: queryKeys.adminAnalysis(analysisId),
    queryFn: () => getAdminAnalysis(analysisId),
    enabled: Boolean(analysisId),
  });
}

export function useAdminAnalysisStatusQuery(analysisId: string, enabled = true) {
  return useQuery({
    queryKey: [...queryKeys.adminAnalysis(analysisId), "status"],
    queryFn: () => getAdminAnalysisStatus(analysisId),
    enabled: Boolean(analysisId) && enabled,
    refetchInterval(query) {
      const status = query.state.data?.analysis.status;
      return status === undefined || status === "pending" || status === "processing" ? 3_000 : false;
    },
  });
}

export function useAdminAuditQuery(filters: Omit<AdminAuditQuery, "cursor" | "limit">) {
  return useInfiniteQuery({
    queryKey: queryKeys.adminAuditEvents(filters),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      listAdminAuditEvents({ ...filters, action: filters.action as AuditAction | "", limit: 20, cursor: pageParam }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useCoachStudentsQuery() {
  return useInfiniteQuery({
    queryKey: queryKeys.coachStudents,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => listCoachStudents({ limit: 20, cursor: pageParam }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
}

export function useCoachStudentQuery(studentId: string) {
  return useQuery({
    queryKey: queryKeys.coachStudent(studentId),
    queryFn: () => getCoachStudent(studentId),
    enabled: Boolean(studentId),
    retry: false,
  });
}

export function useCoachStudentAnalysesQuery(studentId: string) {
  return useInfiniteQuery({
    queryKey: queryKeys.coachStudentAnalyses(studentId),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => listCoachStudentAnalyses(studentId, { limit: 20, cursor: pageParam }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(studentId),
  });
}

export function useCoachStudentAnalysisQuery(studentId: string, analysisId: string) {
  return useQuery({
    queryKey: queryKeys.coachStudentAnalysis(studentId, analysisId),
    queryFn: () => getCoachStudentAnalysis(studentId, analysisId),
    enabled: Boolean(studentId) && Boolean(analysisId),
    retry: false,
  });
}

export function useCoachStudentAnalysisStatusQuery(
  studentId: string,
  analysisId: string,
  enabled = true,
) {
  return useQuery({
    queryKey: [...queryKeys.coachStudentAnalysis(studentId, analysisId), "status"],
    queryFn: () => getCoachStudentAnalysisStatus(studentId, analysisId),
    enabled: Boolean(studentId) && Boolean(analysisId) && enabled,
    refetchInterval(query) {
      const status = query.state.data?.analysis.status;
      return status === undefined || status === "pending" || status === "processing" ? 3_000 : false;
    },
  });
}

export function useCoachContestsQuery(handle: string | null | undefined) {
  return useInfiniteQuery({
    queryKey: queryKeys.coachContests(handle),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => listCoachContests(handle, { limit: 20, cursor: pageParam }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(handle),
    retry: false,
  });
}

export type { AdminAnalysisSummary };

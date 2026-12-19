import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { queryKeys } from "@/lib/api/query-keys";
import {
  useLoginMutation,
  useLogoutMutation,
  useResetPasswordMutation,
  useVerifyTwoFactorMutation,
} from "./hooks";
import { useDeactivateMutation } from "@/features/account-settings/hooks";

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  verifyTwoFactor: vi.fn(),
  logout: vi.fn(),
  resetPassword: vi.fn(),
  resetCsrfToken: vi.fn(),
  deactivateAccount: vi.fn(),
}));

vi.mock("./api", async () => {
  const actual = await vi.importActual<typeof import("./api")>("./api");
  return {
    ...actual,
    login: mocks.login,
    verifyTwoFactor: mocks.verifyTwoFactor,
    logout: mocks.logout,
    resetPassword: mocks.resetPassword,
  };
});
vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>("@/lib/api/client");
  return { ...actual, resetCsrfToken: mocks.resetCsrfToken };
});
vi.mock("@/features/account-settings/api", async () => {
  const actual = await vi.importActual<typeof import("@/features/account-settings/api")>(
    "@/features/account-settings/api",
  );
  return { ...actual, deactivateAccount: mocks.deactivateAccount };
});

const user = {
  id: "fc2ca7ec-42b7-4e31-b71d-76df5f5272ac",
  username: "coder_17",
  email: "coder@example.com",
  isVerified: true,
  createdAt: "2026-01-03T10:15:00.000Z",
};

function seededQueryClient() {
  const queryClient = new QueryClient();
  queryClient.setQueryData(queryKeys.session, { username: "old" });
  queryClient.setQueryData(["analyses", "history"], { analyses: [] });
  queryClient.setQueryData(queryKeys.preferences, { preferences: { theme: "dark" } });
  queryClient.setQueryData(queryKeys.sessions, { sessions: [] });
  queryClient.setQueryData(queryKeys.aiSettings, { preference: null });
  queryClient.setQueryData(queryKeys.trainingPlan, { plan: null });
  queryClient.setQueryData(queryKeys.adminUsers({}), { pages: [] });
  return queryClient;
}

function expectCachesCleared(queryClient: QueryClient) {
  expect(queryClient.getQueryData(queryKeys.preferences)).toBeUndefined();
  expect(queryClient.getQueryData(queryKeys.sessions)).toBeUndefined();
  expect(queryClient.getQueryData(queryKeys.aiSettings)).toBeUndefined();
  expect(queryClient.getQueryData(queryKeys.trainingPlan)).toBeUndefined();
  expect(queryClient.getQueryData(queryKeys.adminUsers({}))).toBeUndefined();
  expect(queryClient.getQueryData(["analyses", "history"])).toBeUndefined();
}

function wrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

describe("auth session cache lifecycle", () => {
  afterEach(() => {
    mocks.login.mockReset();
    mocks.verifyTwoFactor.mockReset();
    mocks.logout.mockReset();
    mocks.resetPassword.mockReset();
    mocks.resetCsrfToken.mockReset();
    mocks.deactivateAccount.mockReset();
  });

  it("clears other account caches before caching a new login session user", async () => {
    const queryClient = seededQueryClient();
    mocks.login.mockResolvedValueOnce({ user });
    const { result } = renderHook(() => useLoginMutation(), { wrapper: wrapper(queryClient) });

    await act(async () => {
      await result.current.mutateAsync({
        identifier: "coder_17",
        password: "correct horse battery",
      });
    });

    expectCachesCleared(queryClient);
    expect(queryClient.getQueryData(queryKeys.session)).toEqual(user);
  });

  it("clears other account caches before caching a two-factor session user", async () => {
    const queryClient = seededQueryClient();
    mocks.verifyTwoFactor.mockResolvedValueOnce(user);
    const { result } = renderHook(() => useVerifyTwoFactorMutation(), {
      wrapper: wrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync({
        email: "coder@example.com",
        code: "038451",
        challengeToken: "challenge-1",
      });
    });

    expectCachesCleared(queryClient);
    expect(queryClient.getQueryData(queryKeys.session)).toEqual(user);
  });

  it("clears all caches and CSRF after logout", async () => {
    const queryClient = seededQueryClient();
    mocks.logout.mockResolvedValueOnce(undefined);
    const { result } = renderHook(() => useLogoutMutation(), { wrapper: wrapper(queryClient) });

    await act(async () => {
      await result.current.mutateAsync();
    });

    expect(mocks.resetCsrfToken).toHaveBeenCalledOnce();
    await waitFor(() => expect(queryClient.getQueryData(queryKeys.session)).toBeUndefined());
    expectCachesCleared(queryClient);
  });

  it("clears CSRF and all cached account data after a successful reset", async () => {
    const queryClient = seededQueryClient();
    mocks.resetPassword.mockResolvedValueOnce(undefined);
    const { result } = renderHook(() => useResetPasswordMutation(), {
      wrapper: wrapper(queryClient),
    });

    await act(async () => {
      await result.current.mutateAsync({
        email: "coder@example.com",
        token: "A".repeat(43),
        newPassword: "a".repeat(12),
      });
    });

    expect(mocks.resetCsrfToken).toHaveBeenCalledOnce();
    await waitFor(() => expect(queryClient.getQueryData(queryKeys.session)).toBeUndefined());
    expectCachesCleared(queryClient);
  });

  it("clears all caches, CSRF, and session data after deactivation", async () => {
    const queryClient = seededQueryClient();
    mocks.deactivateAccount.mockResolvedValueOnce(undefined);
    const { result } = renderHook(() => useDeactivateMutation(), { wrapper: wrapper(queryClient) });

    await act(async () => {
      await result.current.mutateAsync({ password: "secret-password" });
    });

    expect(mocks.resetCsrfToken).toHaveBeenCalledOnce();
    await waitFor(() => expect(queryClient.getQueryData(queryKeys.session)).toBeUndefined());
    expectCachesCleared(queryClient);
  });
});

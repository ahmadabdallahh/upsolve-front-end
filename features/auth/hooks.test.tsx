import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { queryKeys } from "@/lib/api/query-keys";
import { useResetPasswordMutation } from "./hooks";

const mocks = vi.hoisted(() => ({
  resetPassword: vi.fn(),
  resetCsrfToken: vi.fn(),
}));

vi.mock("./api", async () => {
  const actual = await vi.importActual<typeof import("./api")>("./api");
  return { ...actual, resetPassword: mocks.resetPassword };
});
vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>("@/lib/api/client");
  return { ...actual, resetCsrfToken: mocks.resetCsrfToken };
});

describe("useResetPasswordMutation", () => {
  afterEach(() => {
    mocks.resetPassword.mockReset();
    mocks.resetCsrfToken.mockReset();
  });

  it("clears CSRF token and cached session/analyses after a successful reset", async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(queryKeys.session, { username: "old" });
    queryClient.setQueryData(["analyses", "history"], { analyses: [] });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    mocks.resetPassword.mockResolvedValueOnce(undefined);
    const { result } = renderHook(() => useResetPasswordMutation(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        email: "coder@example.com",
        token: "A".repeat(43),
        newPassword: "a".repeat(12),
      });
    });
    expect(mocks.resetCsrfToken).toHaveBeenCalledOnce();
    await waitFor(() => expect(queryClient.getQueryData(queryKeys.session)).toBeUndefined());
    expect(queryClient.getQueryData(["analyses", "history"])).toBeUndefined();
  });
});

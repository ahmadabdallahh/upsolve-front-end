import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import en from "@/messages/en.json";
import { SessionsSection } from "./sessions-section";

const rawAgent =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/features/auth/hooks", () => ({ useSessionExpiredRedirect: () => false }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../hooks", () => ({
  useSessionsQuery: () => ({
    data: {
      sessions: [
        {
          id: "abcdef12-3456-7890-abcd-ef1234567890",
          current: false,
          ip: "203.0.113.42",
          userAgent: rawAgent,
          createdAt: "2026-01-03T10:15:00.000Z",
          lastSeenAt: "2026-01-03T10:15:00.000Z",
        },
      ],
    },
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    isFetching: false,
  }),
  useRevokeOtherSessionsMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useRevokeSessionMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useActivityQuery: () => ({
    data: {
      pages: [
        {
          events: [
            {
              id: "event-1",
              event: "login",
              ip: "203.0.113.42",
              userAgent: rawAgent,
              createdAt: "2026-01-03T10:15:00.000Z",
            },
          ],
          nextCursor: null,
        },
      ],
    },
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    isFetching: false,
    fetchNextPage: vi.fn(),
    hasNextPage: false,
    isFetchingNextPage: false,
  }),
}));

describe("SessionsSection", () => {
  afterEach(cleanup);

  it("shows friendly device labels and masked IP addresses instead of raw session data", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <I18nProvider initialLocale="en" initialMessages={en}>
          <SessionsSection />
        </I18nProvider>
      </QueryClientProvider>,
    );
    expect(screen.getAllByText(/Chrome on Windows/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/IP 203\.0\.113\.x/)).toHaveLength(2);
    expect(screen.queryByText(rawAgent)).not.toBeInTheDocument();
    expect(screen.queryByText("203.0.113.42")).not.toBeInTheDocument();
    expect(screen.queryByText("abcdef12")).not.toBeInTheDocument();
  });
});

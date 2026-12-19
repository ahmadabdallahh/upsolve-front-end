import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ApiError } from "@/lib/api/client";
import { contestSummaryFixture } from "@/test/fixtures/contests";
import { CoachStudentView } from "./coach-student-view";
import en from "@/messages/en.json";

const studentId = "1f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c";
const studentQuery = vi.hoisted(() => ({
  data: undefined as undefined | { student: Record<string, unknown> },
  isPending: false,
  isError: false,
  error: null as unknown,
  refetch: vi.fn(),
  isFetching: false,
}));
const contestQuery = vi.hoisted(() => ({
  data: undefined as
    | undefined
    | {
        pages: Array<{
          handle: string;
          contests: (typeof contestSummaryFixture)[];
          nextCursor: string | null;
        }>;
      },
  isPending: false,
  isError: false,
  error: null as unknown,
  refetch: vi.fn(),
  isFetching: false,
  hasNextPage: false,
  fetchNextPage: vi.fn(),
  isFetchingNextPage: false,
  isFetchNextPageError: false,
}));

vi.mock("@/features/rbac/hooks", () => ({
  useSessionExpiredRedirect: () => false,
  useCoachStudentQuery: () => studentQuery,
  useCoachStudentAnalysesQuery: () => ({
    data: { pages: [{ analyses: [], nextCursor: null }] },
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    isFetching: false,
    hasNextPage: false,
    fetchNextPage: vi.fn(),
    isFetchingNextPage: false,
    isFetchNextPageError: false,
  }),
  useCoachContestsQuery: () => contestQuery,
}));

function renderView() {
  return render(
    <I18nProvider initialLocale="en" initialMessages={en}>
      <CoachStudentView studentId={studentId} />
    </I18nProvider>,
  );
}

describe("CoachStudentView", () => {
  afterEach(() => {
    cleanup();
    contestQuery.data = undefined;
  });

  it("renders the assigned student profile without email", async () => {
    studentQuery.isError = false;
    studentQuery.error = null;
    studentQuery.data = {
      student: {
        id: studentId,
        username: "student_1",
        role: "user",
        codeforcesHandle: "student_cf",
        isVerified: true,
        createdAt: "2026-01-03T10:15:00.000Z",
        displayName: "Student One",
        bio: "Learning DP",
        links: { website: "https://example.com" },
        avatarUrl: null,
      },
    };
    const user = userEvent.setup();
    renderView();

    expect(screen.getByRole("heading", { name: "Student One" })).toBeInTheDocument();
    expect(screen.getByText("@student_1")).toBeInTheDocument();
    expect(screen.getByText("student_cf")).toBeInTheDocument();
    expect(screen.queryByText(/@example\.com/)).not.toBeInTheDocument();

    expect(screen.getByRole("tab", { name: "Contests" })).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Contests" }));
    expect(screen.getByText("No rated contests")).toBeInTheDocument();
  });

  it("links coach contest rows to the shared contest analysis route with student handle", async () => {
    studentQuery.isError = false;
    studentQuery.error = null;
    studentQuery.data = {
      student: {
        id: studentId,
        username: "student_1",
        role: "user",
        codeforcesHandle: "student_cf",
        isVerified: true,
        createdAt: "2026-01-03T10:15:00.000Z",
        displayName: "Student One",
        bio: null,
        links: {},
        avatarUrl: null,
      },
    };
    contestQuery.data = {
      pages: [{ handle: "student_cf", contests: [contestSummaryFixture], nextCursor: null }],
    };
    const user = userEvent.setup();
    renderView();
    await user.click(screen.getByRole("tab", { name: "Contests" }));
    expect(screen.getByRole("link", { name: "View analysis" })).toHaveAttribute(
      "href",
      "/contests/1900?handle=student_cf",
    );
  });

  it("shows a hidden not-found panel for an unassigned or ineligible student", () => {
    studentQuery.isError = true;
    studentQuery.data = undefined;
    studentQuery.error = new ApiError("Student not found.", 404, "NOT_FOUND");
    renderView();

    expect(screen.getByRole("heading", { name: "Student not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to students" })).toHaveAttribute(
      "href",
      "/coach",
    );
  });

  it("shows a forbidden panel when coach access is rejected", () => {
    studentQuery.isError = true;
    studentQuery.data = undefined;
    studentQuery.error = new ApiError("Forbidden", 403, "FORBIDDEN");
    renderView();

    expect(screen.getByRole("heading", { name: "Wrong role for this page" })).toBeInTheDocument();
  });
});

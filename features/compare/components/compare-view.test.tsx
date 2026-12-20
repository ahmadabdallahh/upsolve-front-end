import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nProvider } from "@/components/i18n-provider";
import { ApiError } from "@/lib/api/client";
import { CompareView } from "./compare-view";
import { useCompareAnalysesQuery, useCompletedAnalysesQuery } from "../hooks";
import en from "@/messages/en.json";

vi.mock("../hooks", () => ({
  useCompletedAnalysesQuery: vi.fn(),
  useCompareAnalysesQuery: vi.fn(),
}));
vi.mock("@/features/auth/hooks", () => ({
  useSessionExpiredRedirect: vi.fn(() => false),
  useSessionQuery: vi.fn(() => ({ data: undefined })),
}));

const optionsMock = vi.mocked(useCompletedAnalysesQuery);
const compareMock = vi.mocked(useCompareAnalysesQuery);

const summaries = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    codeforcesUsername: "tourist",
    status: "completed",
    selection: null,
    createdAt: "2026-01-03T10:15:00.000Z",
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    codeforcesUsername: "tourist",
    status: "completed",
    selection: { dateRange: { from: "2026-01-01", to: "2026-01-31" } },
    createdAt: "2026-02-03T10:15:00.000Z",
  },
];

const compareData = {
  base: {
    analysisId: summaries[0].id,
    codeforcesUsername: "tourist",
    createdAt: summaries[0].createdAt,
    selection: null,
    schemaVersion: "1.0.0",
    metricVersion: "1.0.0",
  },
  target: {
    analysisId: summaries[1].id,
    codeforcesUsername: "tourist",
    createdAt: summaries[1].createdAt,
    selection: { dateRange: { from: "2026-01-01", to: "2026-01-31" } },
    schemaVersion: "1.0.0",
    metricVersion: "1.0.0",
  },
  scalar: {
    activityMetrics: {
      submissionCount: { base: 100, target: 140, delta: 40, direction: "up" as const },
      submissionAcceptanceRate: { base: 0.5, target: 0.6, delta: 0.1, direction: "up" as const },
    },
    performanceMetrics: {},
    consistencyMetrics: {},
  },
  collections: {
    topicStatistics: [
      {
        key: "dp",
        base: {
          tag: "dp",
          submissionCount: 10,
          acceptedSubmissionCount: 5,
          uniqueProblemsAttempted: 5,
          uniqueProblemsSolved: 3,
          solveRate: 0.6,
        },
        target: {
          tag: "dp",
          submissionCount: 12,
          acceptedSubmissionCount: 8,
          uniqueProblemsAttempted: 6,
          uniqueProblemsSolved: 5,
          solveRate: 0.833,
        },
        status: "changed" as const,
      },
      {
        key: "math",
        base: null,
        target: {
          tag: "math",
          submissionCount: 5,
          acceptedSubmissionCount: 4,
          uniqueProblemsAttempted: 2,
          uniqueProblemsSolved: 2,
          solveRate: 1,
        },
        status: "added" as const,
      },
    ],
    difficultyStatistics: [],
    languageStatistics: [],
    ratingProgression: [],
  },
};

function renderView(props: { initialBaseId?: string; initialTargetId?: string } = {}) {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nProvider initialLocale="en" initialMessages={en}>
        <CompareView {...props} />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

function queryResult(data: unknown) {
  return { data, isPending: false, isError: false, isFetching: false, refetch: vi.fn() };
}

describe("CompareView", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("shows an empty state when fewer than two comparisons exist", () => {
    optionsMock.mockReturnValue(
      queryResult({ analyses: [summaries[0]], nextCursor: null }) as never,
    );
    compareMock.mockReturnValue({ ...queryResult(undefined), isPending: true } as never);
    renderView();
    expect(
      screen.getByRole("heading", { name: "Need two completed analyses" }),
    ).toBeInTheDocument();
  });

  it("does not auto-pick different handles as the default comparison", () => {
    optionsMock.mockReturnValue(
      queryResult({
        analyses: [
          {
            ...summaries[0],
            id: "33333333-3333-4333-8333-333333333333",
            codeforcesUsername: "Um_nik",
          },
          {
            ...summaries[1],
            id: "44444444-4444-4444-8444-444444444444",
            codeforcesUsername: "tourist",
          },
        ],
        nextCursor: null,
      }) as never,
    );
    compareMock.mockReturnValue({ ...queryResult(undefined), isPending: true } as never);
    renderView();
    expect(
      screen.getByRole("heading", { name: "Need two completed analyses" }),
    ).toBeInTheDocument();
    expect(compareMock).toHaveBeenCalledWith("", "");
  });

  it("renders comparison metrics and filters unchanged collections", async () => {
    const user = userEvent.setup();
    optionsMock.mockReturnValue(
      queryResult({ analyses: [summaries[1], summaries[0]], nextCursor: null }) as never,
    );
    compareMock.mockReturnValue(queryResult(compareData) as never);
    renderView();

    await waitFor(() => expect(compareMock).toHaveBeenCalledWith(summaries[0].id, summaries[1].id));
    expect(await screen.findByText("Metric differences")).toBeInTheDocument();
    expect(screen.getByText("Submissions")).toBeInTheDocument();
    expect(screen.getAllByText("+40").length).toBeGreaterThan(0);
    expect(screen.getAllByText("dp").length).toBeGreaterThan(0);
    expect(screen.getByText("Added")).toBeInTheDocument();

    const baseSelect = screen.getByLabelText("Base analysis (before)");
    await user.selectOptions(baseSelect, summaries[1].id);
    await user.selectOptions(screen.getByLabelText("Target analysis (after)"), summaries[1].id);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Choose two different analyses to compare.",
    );
  });

  it("auto-selects the previous same-handle analysis when a deep link base is newest", async () => {
    optionsMock.mockReturnValue(
      queryResult({ analyses: [summaries[1], summaries[0]], nextCursor: null }) as never,
    );
    compareMock.mockReturnValue(queryResult(compareData) as never);
    renderView({ initialBaseId: summaries[1].id });

    await waitFor(() => expect(compareMock).toHaveBeenCalledWith(summaries[1].id, summaries[0].id));
    expect(screen.getByLabelText("Base analysis (before)")).toHaveValue(summaries[1].id);
    expect(screen.getByLabelText("Target analysis (after)")).toHaveValue(summaries[0].id);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("chooses a different target when only a base deep link is supplied", async () => {
    optionsMock.mockReturnValue(
      queryResult({ analyses: [summaries[1], summaries[0]], nextCursor: null }) as never,
    );
    compareMock.mockReturnValue(queryResult(compareData) as never);
    renderView({ initialBaseId: summaries[0].id });

    await waitFor(() => expect(compareMock).toHaveBeenCalledWith(summaries[0].id, summaries[1].id));
    expect(screen.getByLabelText("Target analysis (after)")).toHaveValue(summaries[1].id);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("maps compare errors to readable copy", async () => {
    optionsMock.mockReturnValue(
      queryResult({ analyses: [summaries[1], summaries[0]], nextCursor: null }) as never,
    );
    compareMock.mockReturnValue({
      ...queryResult(undefined),
      isError: true,
      error: new ApiError("Handle mismatch", 422, "COMPARE_HANDLE_MISMATCH"),
    } as never);
    renderView();
    expect(
      await screen.findByRole("heading", { name: "Could not compare analyses" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Both analyses must use the same Codeforces handle."),
    ).toBeInTheDocument();
  });
});

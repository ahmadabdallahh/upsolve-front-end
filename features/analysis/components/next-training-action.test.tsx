import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import type { TrainingPlanResult } from "@/lib/api/contracts";
import { useTrainingPlanQuery } from "@/features/training/hooks";
import { NextTrainingAction } from "./next-training-action";
import en from "@/messages/en.json";

vi.mock("@/features/training/hooks", () => ({
  useTrainingPlanQuery: vi.fn(),
}));
vi.mock("@/features/auth/hooks", () => ({
  useSessionExpiredRedirect: () => false,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

const mockQuery = vi.mocked(useTrainingPlanQuery);

const stats = {
  totalItems: 2,
  doneItems: 1,
  skippedItems: 0,
  pendingItems: 1,
  completionRatio: 0.5,
  weeklyStreak: 3,
};

const plan: TrainingPlanResult = {
  plan: {
    id: "11111111-1111-4111-8111-111111111111",
    userId: "22222222-2222-4222-8222-222222222222",
    analysisId: null,
    handle: "coder",
    status: "active",
    weekStart: "2026-12-14",
    summary: "Focus on DP.",
    createdAt: "2026-12-14T10:00:00.000Z",
    lastSyncedAt: null,
    archivedAt: null,
    items: [
      {
        id: "33333333-3333-4333-8333-333333333333",
        planId: "11111111-1111-4111-8111-111111111111",
        problemIdentity: "1A",
        contestId: 1,
        problemIndex: "A",
        title: "Theatre Square",
        rating: 800,
        tags: ["math"],
        reason: "Builds basics.",
        origin: "weak_tag",
        status: "pending",
        completedAt: null,
        skippedAt: null,
        createdAt: "2026-12-14T10:00:00.000Z",
      },
    ],
  },
  stats,
  history: [],
};

const completed: TrainingPlanResult = {
  ...plan,
  plan: {
    ...plan.plan!,
    items: [{ ...plan.plan!.items[0], status: "done" }],
  },
  stats: { ...stats, doneItems: 1, pendingItems: 0, completionRatio: 1 },
};

function mockResult(overrides: Partial<ReturnType<typeof useTrainingPlanQuery>>) {
  mockQuery.mockReturnValue({
    data: undefined,
    isPending: false,
    isError: false,
    error: null,
    isFetching: false,
    refetch: vi.fn(),
    ...overrides,
  } as unknown as ReturnType<typeof useTrainingPlanQuery>);
}

function renderCard() {
  return render(
    <I18nProvider initialLocale="en" initialMessages={en}>
      <NextTrainingAction />
    </I18nProvider>,
  );
}

describe("NextTrainingAction", () => {
  beforeEach(() => mockResult({ isPending: true }));
  afterEach(cleanup);

  it("shows the loading panel while pending", () => {
    renderCard();
    expect(screen.getByRole("status")).toHaveAccessibleName("Loading next training action");
  });

  it("shows the empty state with an anchor to the analysis form", () => {
    mockResult({
      data: {
        plan: null,
        stats: { ...stats, totalItems: 0, doneItems: 0, pendingItems: 0 },
        history: [],
      },
    });
    renderCard();
    expect(
      screen.getByRole("heading", { name: "Turn analysis into practice" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start an analysis" })).toHaveAttribute(
      "href",
      "#new-analysis-heading",
    );
  });

  it("shows the next pending problem and stats", () => {
    mockResult({ data: plan });
    renderCard();
    expect(screen.getByRole("heading", { name: "Your next problem" })).toBeInTheDocument();
    expect(screen.getByText("1 of 2 done")).toBeInTheDocument();
    expect(screen.getByText("Streak: 3 weeks")).toBeInTheDocument();
    expect(screen.getByText("Builds basics.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Theatre Square" })).toHaveAttribute(
      "href",
      "https://codeforces.com/contest/1/problem/A",
    );
    expect(screen.getByRole("link", { name: "Theatre Square" })).toHaveAttribute(
      "target",
      "_blank",
    );
    expect(screen.getByRole("link", { name: "Open Training" })).toHaveAttribute(
      "href",
      "/training",
    );
  });

  it("shows the completed state when no pending item remains", () => {
    mockResult({ data: completed });
    renderCard();
    expect(screen.getByRole("heading", { name: "Weekly plan complete" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open Training" })).toHaveAttribute(
      "href",
      "/training",
    );
  });

  it("shows an error state and retries", async () => {
    const refetch = vi.fn();
    mockResult({ isError: true, error: new Error("boom"), refetch });
    renderCard();
    expect(screen.getByRole("alert")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});

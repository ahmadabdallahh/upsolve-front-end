import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ApiError } from "@/lib/api/client";
import type { TrainingPlanResult } from "@/lib/api/contracts";
import { formatDate } from "@/lib/utils";
import { TrainingView } from "./training-view";
import { baseStats, makeItem, makePlan, makeResult } from "@/test/fixtures/training";
import en from "@/messages/en.json";

const testMessages = {
  ...en,
  Training: {
    ...en.Training,
    header: {
      ...en.Training.header,
      goal: "Goal: {current} → {target}, {weekly}/week",
    },
  },
};

const state = vi.hoisted(() => ({
  query: {
    data: undefined as TrainingPlanResult | undefined,
    isPending: true,
    isError: false,
    error: null as unknown,
    isFetching: false,
    refetch: vi.fn(),
  },
  regenerate: {
    mutateAsync: vi.fn(),
    mutate: vi.fn(),
    isPending: false,
    variables: undefined as unknown,
  },
  nextWeek: {
    mutateAsync: vi.fn(),
    mutate: vi.fn(),
    isPending: false,
    variables: undefined as unknown,
  },
  sync: {
    mutate: vi.fn(),
    mutateAsync: vi.fn(),
    isPending: false,
    variables: undefined as unknown,
  },
  updateItem: {
    mutate: vi.fn(),
    mutateAsync: vi.fn(),
    isPending: false,
    variables: undefined as { itemId: string; status: "done" | "skipped" } | undefined,
  },
  sessionExpired: vi.fn((error: unknown) => {
    void error;
    return false;
  }),
}));

vi.mock("../hooks", () => ({
  useTrainingPlanQuery: () => state.query,
  useRegenerateTrainingPlanMutation: () => state.regenerate,
  useNextWeekTrainingPlanMutation: () => state.nextWeek,
  useSyncTrainingPlanMutation: () => state.sync,
  useUpdateTrainingItemMutation: () => state.updateItem,
}));
vi.mock("@/features/auth/hooks", () => ({
  useSessionExpiredRedirect: (error: unknown) => state.sessionExpired(error),
}));

function renderView() {
  return render(
    <I18nProvider initialLocale="en" initialMessages={testMessages}>
      <TrainingView />
    </I18nProvider>,
  );
}

describe("TrainingView", () => {
  beforeEach(() => {
    state.query = {
      data: undefined,
      isPending: false,
      isError: false,
      error: null,
      isFetching: false,
      refetch: vi.fn(),
    };
    state.regenerate = {
      mutateAsync: vi.fn(),
      mutate: vi.fn(),
      isPending: false,
      variables: undefined,
    };
    state.nextWeek = {
      mutateAsync: vi.fn(),
      mutate: vi.fn(),
      isPending: false,
      variables: undefined,
    };
    state.sync = { mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false, variables: undefined };
    state.updateItem = {
      mutate: vi.fn(),
      mutateAsync: vi.fn(),
      isPending: false,
      variables: undefined,
    };
    state.sessionExpired = vi.fn((error: unknown) => {
      void error;
      return false;
    });
  });

  afterEach(() => cleanup());

  it("renders the loading skeleton while the plan loads", () => {
    state.query.isPending = true;
    renderView();

    expect(screen.getByLabelText("Loading training plan")).toBeInTheDocument();
  });

  it("shows the empty plan state with a CTA to the dashboard", () => {
    state.query.data = makeResult({ plan: null, stats: baseStats, history: [] });
    renderView();

    expect(
      screen.getByRole("heading", { level: 1, name: "Train with intent." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "No training plan yet" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start an analysis" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    expect(screen.getByRole("button", { name: "Generate plan" })).toBeInTheDocument();
  });

  it("renders header, progress, streak, item link and reason", () => {
    const doneItem = makeItem({
      id: "item-done",
      problemIndex: "B",
      title: "First Problem",
      rating: 1900,
      tags: ["graphs"],
      reason: "Practice graph traversal.",
      status: "done",
    });
    const pendingItem = makeItem({ id: "item-open" });
    state.query.data = makeResult({
      plan: makePlan({ items: [doneItem, pendingItem] }),
      stats: {
        totalItems: 2,
        doneItems: 1,
        skippedItems: 0,
        pendingItems: 1,
        completionRatio: 0.5,
        weeklyStreak: 3,
      },
    });
    renderView();

    const week = formatDate("2026-06-01T12:00:00.000Z", { dateStyle: "medium" }, "en");
    expect(screen.getByText(`Week of ${week}`)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Your weekly training plan" })).toBeInTheDocument();
    expect(screen.getByText("Handle: tourist")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View source report" })).toHaveAttribute(
      "href",
      "/reports/analysis-1",
    );
    expect(screen.getByText("Focus on DP and graphs.")).toBeInTheDocument();

    const progressbar = screen.getByRole("progressbar", { name: "Training plan completion" });
    expect(progressbar).toHaveAttribute("aria-valuenow", "50");
    expect(screen.getByText("1 of 2 done · 50%")).toBeInTheDocument();
    expect(screen.getByText("Weekly streak")).toBeInTheDocument();
    expect(screen.getByText("3 weeks")).toBeInTheDocument();

    const problemLink = screen.getByRole("link", {
      name: "Open Two Sum on Codeforces (opens in a new tab)",
    });
    expect(problemLink).toHaveAttribute("href", "https://codeforces.com/contest/1900/problem/A");
    expect(problemLink).toHaveAttribute("target", "_blank");
    expect(problemLink).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText("Rating 1200")).toBeInTheDocument();
    expect(screen.getByText("dp")).toBeInTheDocument();
    expect(screen.getByText("Build confidence with arrays.")).toBeInTheDocument();
  });

  it("surfaces saved onboarding goals in the training header", async () => {
    window.localStorage.setItem(
      "upsolve:onboarding:22222222-2222-4222-8222-222222222222",
      JSON.stringify({ currentRating: "1400", targetRating: "1900", weeklyBudget: "6" }),
    );
    state.query.data = makeResult();
    renderView();

    const goal = await screen.findByTestId("onboarding-goal");
    expect(goal).toHaveTextContent("Goal: 1400 → 1900, 6/week");
    window.localStorage.removeItem("upsolve:onboarding:22222222-2222-4222-8222-222222222222");
  });

  it("shows a query error and retries", async () => {
    const user = userEvent.setup();
    state.query.isError = true;
    state.query.error = new ApiError("Service down", 500, "INTERNAL_ERROR");
    renderView();

    expect(
      screen.getByRole("heading", { name: "Could not load your training plan" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Service down")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(state.query.refetch).toHaveBeenCalledTimes(1));
  });
});

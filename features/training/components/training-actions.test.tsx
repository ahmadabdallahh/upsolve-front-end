import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ApiError } from "@/lib/api/client";
import type { TrainingPlanResult } from "@/lib/api/contracts";
import { formatDate } from "@/lib/utils";
import { TrainingView } from "./training-view";
import { baseStats, makeHistory, makeItem, makePlan, makeResult } from "@/test/fixtures/training";
import en from "@/messages/en.json";

const state = vi.hoisted(() => ({
  query: {
    data: undefined as TrainingPlanResult | undefined,
    isPending: false,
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
    <I18nProvider initialLocale="en" initialMessages={en}>
      <TrainingView />
    </I18nProvider>,
  );
}

describe("TrainingView actions", () => {
  beforeEach(() => {
    state.query = {
      data: makeResult(),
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

  it("maps regenerate 422 TRAINING_ANALYSIS_REQUIRED to an inline alert", async () => {
    const user = userEvent.setup();
    state.regenerate.mutateAsync.mockRejectedValueOnce(
      new ApiError("Analysis required", 422, "TRAINING_ANALYSIS_REQUIRED"),
    );
    renderView();

    await user.click(screen.getByRole("button", { name: "Regenerate plan" }));
    await user.click(
      screen.getByRole("button", { name: "Confirm regenerate (archives progress)" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Complete an analysis before generating a training plan.",
    );
  });

  it("calls update mutation with item and status, then disables while pending", async () => {
    const user = userEvent.setup();
    renderView();

    await user.click(screen.getByRole("button", { name: "Mark Two Sum as done" }));
    expect(state.updateItem.mutate.mock.calls[0][0]).toEqual({ itemId: "item-a", status: "done" });
    await user.click(screen.getByRole("button", { name: "Skip Two Sum" }));
    expect(state.updateItem.mutate.mock.calls[1][0]).toEqual({
      itemId: "item-a",
      status: "skipped",
    });

    cleanup();
    state.updateItem.isPending = true;
    state.updateItem.variables = { itemId: "item-a", status: "done" };
    renderView();

    const doneButton = screen.getByRole("button", { name: "Mark Two Sum as done" });
    expect(doneButton).toBeDisabled();
    expect(doneButton).toHaveTextContent("Saving");
    expect(screen.getByRole("button", { name: "Skip Two Sum" })).toBeDisabled();
  });

  it("disables every item control while any plan mutation is pending", () => {
    const first = makeItem({ id: "item-a", title: "First Problem" });
    const second = makeItem({ id: "item-b", problemIndex: "B", title: "Second Problem" });
    state.query.data = makeResult({ plan: makePlan({ items: [first, second] }) });
    state.updateItem.isPending = true;
    state.updateItem.variables = { itemId: "item-a", status: "done" };
    renderView();

    expect(screen.getByRole("button", { name: "Mark Second Problem as done" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Skip Second Problem" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Regenerate plan" })).toBeDisabled();
  });

  it("hides skipped items with a note and shows the all-skipped empty state", () => {
    const visible = makeItem({ id: "item-visible", title: "Visible Problem" });
    const skipped = makeItem({
      id: "item-skipped",
      problemIndex: "C",
      title: "Hidden Problem",
      status: "skipped",
    });
    state.query.data = makeResult({
      plan: makePlan({ items: [visible, skipped] }),
      stats: {
        totalItems: 2,
        doneItems: 0,
        skippedItems: 1,
        pendingItems: 1,
        completionRatio: 0,
        weeklyStreak: 0,
      },
    });
    renderView();

    expect(
      screen.getByRole("link", { name: "Open Visible Problem on Codeforces (opens in a new tab)" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Open Hidden Problem on Codeforces (opens in a new tab)" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Skipped (1)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Restore" })).toBeInTheDocument();

    cleanup();
    state.query.data = makeResult({
      plan: makePlan({ items: [skipped] }),
      stats: {
        totalItems: 1,
        doneItems: 0,
        skippedItems: 1,
        pendingItems: 0,
        completionRatio: 0,
        weeklyStreak: 0,
      },
    });
    renderView();

    expect(screen.getByRole("heading", { name: "All problems skipped" })).toBeInTheDocument();
    expect(
      screen.getByText("Regenerate the plan to get fresh recommendations."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Restore all" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Regenerate plan" }).length).toBeGreaterThan(0);
  });

  it("requires confirmation before regenerating from the all-skipped state", async () => {
    const user = userEvent.setup();
    const skipped = makeItem({ id: "item-skipped", status: "skipped" });
    state.query.data = makeResult({
      plan: makePlan({ items: [skipped] }),
      stats: {
        totalItems: 1,
        doneItems: 0,
        skippedItems: 1,
        pendingItems: 0,
        completionRatio: 0,
        weeklyStreak: 0,
      },
    });
    renderView();

    const buttons = screen.getAllByRole("button", { name: "Regenerate plan" });
    await user.click(buttons[buttons.length - 1]);
    expect(state.regenerate.mutate).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole("button", { name: "Confirm regenerate (archives progress)" }),
    );
    expect(state.regenerate.mutate).toHaveBeenCalledOnce();
  });

  it("shows archived history, then empty history and summary fallback", () => {
    const entry = makeHistory();
    state.query.data = makeResult({ history: [entry] });
    renderView();

    const week = formatDate(entry.weekStart, { dateStyle: "medium" }, "en");
    const archived = formatDate(entry.archivedAt, { dateStyle: "medium" }, "en");
    expect(screen.getByText(`Week of ${week}`)).toBeInTheDocument();
    expect(screen.getByText("3 of 4 done")).toBeInTheDocument();
    expect(screen.getByText(`Archived ${archived}`)).toBeInTheDocument();

    cleanup();
    state.query.data = makeResult({
      plan: makePlan({ summary: "   " }),
      history: [],
    });
    renderView();

    expect(
      screen.getByText("Follow the plan below to turn your analysis into deliberate practice."),
    ).toBeInTheDocument();
    expect(screen.getByText("No archived weeks yet.")).toBeInTheDocument();
  });

  it("renders localized origin labels for training items", () => {
    const item = makeItem({ id: "item-origin", origin: "missed_contest" });
    state.query.data = makeResult({ plan: makePlan({ items: [item] }) });
    renderView();
    expect(screen.getByText("From a missed contest problem")).toBeInTheDocument();
  });

  it("shows next-week prompt when the plan is complete and calls next-week on click", async () => {
    const user = userEvent.setup();
    const done = makeItem({ id: "item-done", status: "done" });
    state.query.data = makeResult({
      plan: makePlan({ items: [done] }),
      stats: { ...baseStats, totalItems: 1, doneItems: 1, pendingItems: 0, completionRatio: 1 },
    });
    renderView();
    expect(screen.getByText("This week's plan is complete")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Run new analysis" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    expect(screen.getByRole("link", { name: "Compare with last week" })).toHaveAttribute(
      "href",
      "/compare?baseId=analysis-1",
    );
    await user.click(screen.getByRole("button", { name: "Start next week" }));
    expect(state.nextWeek.mutateAsync).toHaveBeenCalledTimes(1);
  });

  it("shows a week-ended prompt for stale plan weeks", () => {
    state.query.data = makeResult({
      plan: makePlan({ weekStart: "2020-01-06", items: [makeItem()] }),
    });
    renderView();
    expect(screen.getByText("This plan week has ended")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start next week" })).toBeInTheDocument();
  });

  it("tracks plan_completed once per completed plan", () => {
    window.localStorage.clear();
    const done = makeItem({ id: "item-done", status: "done" });
    state.query.data = makeResult({
      plan: makePlan({ items: [done] }),
      stats: { ...baseStats, totalItems: 1, doneItems: 1, pendingItems: 0, completionRatio: 1 },
    });
    const { rerender } = renderView();
    rerender(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <TrainingView />
      </I18nProvider>,
    );
    const events = JSON.parse(window.localStorage.getItem("upsolve:analytics") ?? "[]") as {
      event: string;
    }[];
    expect(events.filter((entry) => entry.event === "plan_completed")).toHaveLength(1);
  });
});

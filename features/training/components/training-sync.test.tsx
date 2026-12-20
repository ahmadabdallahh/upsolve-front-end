import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ApiError } from "@/lib/api/client";
import type { TrainingPlanResult } from "@/lib/api/contracts";
import { formatDate } from "@/lib/utils";
import { TrainingView } from "./training-view";
import { baseStats, makeItem, makePlan, makeResult } from "@/test/fixtures/training";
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
    variables: undefined as unknown,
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

function view() {
  return (
    <I18nProvider initialLocale="en" initialMessages={en}>
      <TrainingView />
    </I18nProvider>
  );
}

function renderView() {
  return render(view());
}

function makeQuery(data: TrainingPlanResult | undefined) {
  return {
    data,
    isPending: false,
    isError: false,
    error: null,
    isFetching: false,
    refetch: vi.fn(),
  };
}

describe("TrainingView sync", () => {
  beforeEach(() => {
    state.query = makeQuery(makeResult());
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

  it("auto-syncs once per plan id on load", () => {
    const { rerender } = renderView();
    expect(state.sync.mutate).toHaveBeenCalledTimes(1);
    expect(state.sync.mutate.mock.calls[0][0]).toBeUndefined();

    state.query = makeQuery(makeResult({ plan: makePlan() }));
    rerender(view());
    expect(state.sync.mutate).toHaveBeenCalledTimes(1);
  });

  it("skips auto-sync when there is no active plan", () => {
    state.query = makeQuery(makeResult({ plan: null, stats: baseStats, history: [] }));
    renderView();
    expect(state.sync.mutate).not.toHaveBeenCalled();
  });

  it("calls sync on manual Sync now click", async () => {
    const user = userEvent.setup();
    renderView();
    state.sync.mutate.mockClear();

    await user.click(screen.getByRole("button", { name: "Sync now" }));
    expect(state.sync.mutate).toHaveBeenCalledTimes(1);
  });

  it("shows pending label and disables Sync now while syncing", () => {
    state.sync.isPending = true;
    renderView();

    const button = screen.getByRole("button", { name: "Syncing" });
    expect(button).toBeDisabled();
  });

  it("shows sync failure inline and retries manually", async () => {
    const user = userEvent.setup();
    state.sync.mutate.mockImplementationOnce(
      (_variables: unknown, options?: { onError?: (cause: unknown) => void }) => {
        options?.onError?.(new ApiError("Sync failed", 500, "INTERNAL_ERROR"));
      },
    );
    renderView();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Could not sync your plan");
    expect(alert).toHaveTextContent("Sync failed");

    await user.click(screen.getByRole("button", { name: "Retry sync" }));
    expect(state.sync.mutate).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });

  it("shows last synced time or a not-synced status", () => {
    const syncedAt = "2026-06-01T12:34:00.000Z";
    state.query = makeQuery(makeResult({ plan: makePlan({ lastSyncedAt: syncedAt }) }));
    renderView();
    const formatted = formatDate(syncedAt, { dateStyle: "medium", timeStyle: "short" }, "en");
    expect(screen.getByText(`Last synced ${formatted}`)).toBeInTheDocument();

    cleanup();
    state.query = makeQuery(makeResult({ plan: makePlan({ lastSyncedAt: null }) }));
    renderView();
    expect(screen.getByText("Not synced yet")).toBeInTheDocument();
  });

  it("reflects synced cache data in items and status", () => {
    const pendingItem = makeItem();
    state.query = makeQuery(makeResult({ plan: makePlan({ items: [pendingItem] }) }));
    const { rerender } = renderView();
    expect(within(screen.getByRole("listitem")).getByText("Pending")).toBeInTheDocument();

    const doneItem = makeItem({ status: "done", completedAt: "2026-06-02T00:00:00.000Z" });
    state.query = makeQuery(
      makeResult({
        plan: makePlan({ items: [doneItem], lastSyncedAt: "2026-06-02T00:00:00.000Z" }),
        stats: { ...baseStats, totalItems: 1, doneItems: 1, completionRatio: 1 },
      }),
    );
    rerender(view());
    const item = within(screen.getByRole("listitem"));
    expect(item.getAllByText("Done")).toHaveLength(2);
    expect(item.queryByText("Pending")).not.toBeInTheDocument();
  });
});

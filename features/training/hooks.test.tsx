import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { queryKeys } from "@/lib/api/query-keys";
import type { TrainingPlanResult } from "@/lib/api/contracts";
import {
  useNextWeekTrainingPlanMutation,
  useRegenerateTrainingPlanMutation,
  useSyncTrainingPlanMutation,
  useUpdateTrainingItemMutation,
} from "./hooks";

const mocks = vi.hoisted(() => ({
  regenerateTrainingPlan: vi.fn(),
  nextWeekTrainingPlan: vi.fn(),
  syncTrainingPlan: vi.fn(),
  updateTrainingItem: vi.fn(),
}));

vi.mock("./api", async () => {
  const actual = await vi.importActual<typeof import("./api")>("./api");
  return { ...actual, ...mocks };
});

const result = {
  plan: null,
  stats: {
    totalItems: 0,
    doneItems: 0,
    skippedItems: 0,
    pendingItems: 0,
    completionRatio: 0,
    weeklyStreak: 0,
  },
  history: [],
} as TrainingPlanResult;

function setup() {
  const queryClient = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

describe("training hooks", () => {
  afterEach(() => {
    mocks.regenerateTrainingPlan.mockReset();
    mocks.nextWeekTrainingPlan.mockReset();
    mocks.syncTrainingPlan.mockReset();
    mocks.updateTrainingItem.mockReset();
    window.localStorage.clear();
  });

  it("caches the regenerated plan on success", async () => {
    const { queryClient, wrapper } = setup();
    mocks.regenerateTrainingPlan.mockResolvedValueOnce(result);
    const { result: hook } = renderHook(() => useRegenerateTrainingPlanMutation(), { wrapper });

    await hook.current.mutateAsync();

    expect(queryClient.getQueryData(queryKeys.trainingPlan)).toEqual(result);
  });

  it("invalidates the plan on regenerate error", async () => {
    const { queryClient, wrapper } = setup();
    queryClient.setQueryData(queryKeys.trainingPlan, result);
    mocks.regenerateTrainingPlan.mockRejectedValueOnce(new Error("boom"));
    const { result: hook } = renderHook(() => useRegenerateTrainingPlanMutation(), { wrapper });

    await hook.current.mutateAsync().catch(() => undefined);

    await waitFor(() =>
      expect(queryClient.getQueryState(queryKeys.trainingPlan)?.isInvalidated).toBe(true),
    );
  });

  it("caches the synced plan and invalidates on error", async () => {
    const { queryClient, wrapper } = setup();
    mocks.syncTrainingPlan.mockResolvedValueOnce(result);
    const { result: hook } = renderHook(() => useSyncTrainingPlanMutation(), { wrapper });

    await hook.current.mutateAsync();
    expect(queryClient.getQueryData(queryKeys.trainingPlan)).toEqual(result);

    mocks.syncTrainingPlan.mockRejectedValueOnce(new Error("boom"));
    await hook.current.mutateAsync().catch(() => undefined);
    await waitFor(() =>
      expect(queryClient.getQueryState(queryKeys.trainingPlan)?.isInvalidated).toBe(true),
    );
  });

  it("does not let a stale response overwrite a newer plan", async () => {
    const { queryClient, wrapper } = setup();
    let resolveStale!: (value: TrainingPlanResult) => void;
    let resolveFresh!: (value: TrainingPlanResult) => void;
    const stale = { ...result };
    const fresh = { ...result };
    mocks.updateTrainingItem
      .mockImplementationOnce(
        () =>
          new Promise<TrainingPlanResult>((resolve) => {
            resolveStale = resolve;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise<TrainingPlanResult>((resolve) => {
            resolveFresh = resolve;
          }),
      );
    const { result: hook } = renderHook(() => useUpdateTrainingItemMutation(), { wrapper });

    const first = hook.current.mutateAsync({ itemId: "item-1", status: "done" });
    const second = hook.current.mutateAsync({ itemId: "item-2", status: "done" });
    await waitFor(() => expect(mocks.updateTrainingItem).toHaveBeenCalledTimes(2));

    resolveFresh(fresh);
    await second;
    expect(queryClient.getQueryData(queryKeys.trainingPlan)).toBe(fresh);

    resolveStale(stale);
    await first;
    expect(queryClient.getQueryData(queryKeys.trainingPlan)).toBe(fresh);
  });

  it("caches the updated plan and invalidates on error", async () => {
    const { queryClient, wrapper } = setup();
    mocks.updateTrainingItem.mockResolvedValueOnce(result);
    const { result: hook } = renderHook(() => useUpdateTrainingItemMutation(), { wrapper });

    await hook.current.mutateAsync({ itemId: "item-1", status: "skipped" });
    expect(mocks.updateTrainingItem).toHaveBeenCalledWith("item-1", "skipped");
    expect(queryClient.getQueryData(queryKeys.trainingPlan)).toEqual(result);

    mocks.updateTrainingItem.mockRejectedValueOnce(new Error("boom"));
    await hook.current.mutateAsync({ itemId: "item-1", status: "done" }).catch(() => undefined);
    await waitFor(() =>
      expect(queryClient.getQueryState(queryKeys.trainingPlan)?.isInvalidated).toBe(true),
    );
  });

  it("caches next week's plan and tracks plan_created only on mutation success", async () => {
    const { queryClient, wrapper } = setup();
    mocks.nextWeekTrainingPlan.mockResolvedValueOnce(result);
    const { result: hook } = renderHook(() => useNextWeekTrainingPlanMutation(), { wrapper });

    await hook.current.mutateAsync();

    expect(queryClient.getQueryData(queryKeys.trainingPlan)).toEqual(result);
    const events = JSON.parse(window.localStorage.getItem("upsolve:analytics") ?? "[]") as {
      event: string;
      properties: Record<string, unknown>;
    }[];
    expect(events.map((entry) => entry.event)).toContain("plan_created");
    expect(events.find((entry) => entry.event === "plan_created")?.properties).toEqual({
      source: "next_week",
    });
  });

  it("tracks training_item_completed when an item is marked done", async () => {
    const { wrapper } = setup();
    mocks.updateTrainingItem.mockResolvedValueOnce(result);
    const { result: hook } = renderHook(() => useUpdateTrainingItemMutation(), { wrapper });

    await hook.current.mutateAsync({ itemId: "item-1", status: "done" });
    const events = JSON.parse(window.localStorage.getItem("upsolve:analytics") ?? "[]") as {
      event: string;
    }[];
    expect(events.map((entry) => entry.event)).toContain("training_item_completed");
  });
});

import type {
  TrainingHistoryEntry,
  TrainingPlan,
  TrainingPlanItem,
  TrainingPlanResult,
  TrainingStats,
} from "@/lib/api/contracts";

const planId = "11111111-1111-4111-8111-111111111111";
const userId = "22222222-2222-4222-8222-222222222222";

export const baseStats: TrainingStats = {
  totalItems: 0,
  doneItems: 0,
  skippedItems: 0,
  pendingItems: 0,
  completionRatio: 0,
  weeklyStreak: 0,
};

export function makeItem(overrides: Partial<TrainingPlanItem> = {}): TrainingPlanItem {
  return {
    id: `item-${overrides.problemIndex ?? "a"}`,
    planId,
    problemIdentity: "1900A",
    contestId: 1900,
    problemIndex: "A",
    title: "Two Sum",
    rating: 1200,
    tags: ["dp"],
    reason: "Build confidence with arrays.",
    origin: "weak_tag",
    status: "pending",
    completedAt: null,
    skippedAt: null,
    createdAt: "2026-06-01T00:00:00.000Z",
    ...overrides,
  };
}

export function makePlan(overrides: Partial<TrainingPlan> = {}): TrainingPlan {
  return {
    id: planId,
    userId,
    analysisId: "analysis-1",
    handle: "tourist",
    status: "active",
    weekStart: "2026-06-01T12:00:00.000Z",
    summary: "Focus on DP and graphs.",
    createdAt: "2026-06-01T00:00:00.000Z",
    lastSyncedAt: null,
    archivedAt: null,
    items: [makeItem()],
    ...overrides,
  };
}

export function makeHistory(overrides: Partial<TrainingHistoryEntry> = {}): TrainingHistoryEntry {
  return {
    id: "33333333-3333-4333-8333-333333333333",
    weekStart: "2026-05-25T12:00:00.000Z",
    createdAt: "2026-05-25T00:00:00.000Z",
    archivedAt: "2026-06-01T12:00:00.000Z",
    totalItems: 4,
    doneItems: 3,
    ...overrides,
  };
}

export function makeResult(overrides: Partial<TrainingPlanResult> = {}): TrainingPlanResult {
  return {
    plan: makePlan(),
    stats: baseStats,
    history: [],
    ...overrides,
  };
}

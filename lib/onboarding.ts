const ONBOARDING_STORAGE_PREFIX = "upsolve:onboarding";

export type OnboardingGoals = {
  currentRating: string;
  targetRating: string;
  weeklyBudget: string;
};

type StoredOnboarding = Partial<OnboardingGoals> & { skipped?: boolean };

function onboardingKey(userId?: string) {
  return `${ONBOARDING_STORAGE_PREFIX}:${userId ?? "anon"}`;
}

function readStoredOnboarding(userId?: string): StoredOnboarding | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(onboardingKey(userId));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as StoredOnboarding) : {};
  } catch {
    return null;
  }
}

export function hasCompletedOnboarding(userId?: string) {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(onboardingKey(userId)) !== null;
  } catch {
    return false;
  }
}

export function saveOnboardingGoals(userId: string | undefined, goals: OnboardingGoals) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(onboardingKey(userId), JSON.stringify(goals));
  } catch {
    // Storage can be blocked; the card still dismisses for this visit.
  }
}

export function skipOnboarding(userId?: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(onboardingKey(userId), JSON.stringify({ skipped: true }));
  } catch {
    // Storage can be blocked; the card still dismisses for this visit.
  }
}

export function readOnboardingGoals(userId?: string): OnboardingGoals | null {
  const stored = readStoredOnboarding(userId);
  if (!stored) return null;
  const goals = {
    currentRating: typeof stored.currentRating === "string" ? stored.currentRating : "",
    targetRating: typeof stored.targetRating === "string" ? stored.targetRating : "",
    weeklyBudget: typeof stored.weeklyBudget === "string" ? stored.weeklyBudget : "",
  };
  if (!goals.currentRating && !goals.targetRating && !goals.weeklyBudget) return null;
  return goals;
}

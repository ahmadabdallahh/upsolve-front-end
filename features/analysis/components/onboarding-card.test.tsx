import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import en from "@/messages/en.json";
import { OnboardingCard } from "./onboarding-card";

const state = vi.hoisted(() => ({
  user: { id: "22222222-2222-4222-8222-222222222222", codeforcesHandle: "" },
  update: { mutateAsync: vi.fn(async () => undefined), isPending: false },
}));

vi.mock("@/features/auth/hooks", () => ({
  useSessionQuery: () => ({ data: state.user }),
}));
vi.mock("@/features/account-settings/hooks", () => ({
  useUpdateProfileMutation: () => state.update,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

function renderCard() {
  return render(
    <I18nProvider initialLocale="en" initialMessages={en}>
      <OnboardingCard />
    </I18nProvider>,
  );
}

describe("OnboardingCard", () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it("persists Skip dismissal across mounts", async () => {
    const user = userEvent.setup();
    renderCard();
    expect(screen.getByText("Tell us your Codeforces goal")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Skip" }));
    expect(window.localStorage.getItem(`upsolve:onboarding:${state.user.id}`)).not.toBeNull();
    cleanup();
    renderCard();
    expect(screen.queryByText("Tell us your Codeforces goal")).not.toBeInTheDocument();
  });

  it("saves goals under the user's onboarding storage key", async () => {
    const user = userEvent.setup();
    renderCard();
    await user.type(screen.getByLabelText("Current rating"), "1400");
    await user.type(screen.getByLabelText("Target rating"), "1900");
    await user.clear(screen.getByLabelText("Problems per week"));
    await user.type(screen.getByLabelText("Problems per week"), "6");
    await user.click(screen.getByRole("button", { name: "Save setup" }));
    expect(
      JSON.parse(window.localStorage.getItem(`upsolve:onboarding:${state.user.id}`) ?? "{}"),
    ).toEqual({ currentRating: "1400", targetRating: "1900", weeklyBudget: "6" });
  });
});

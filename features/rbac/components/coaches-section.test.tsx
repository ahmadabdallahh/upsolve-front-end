import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { CoachesSection } from "./coaches-section";
import en from "@/messages/en.json";

const coachesQuery = vi.hoisted(() => ({
  data: undefined as undefined | { coaches: Array<Record<string, unknown>> },
  isPending: false,
  isError: false,
  error: null as unknown,
  refetch: vi.fn(),
  isFetching: false,
}));

vi.mock("../hooks", () => ({
  useMyCoachesQuery: () => coachesQuery,
}));
vi.mock("@/features/auth/hooks", () => ({
  useSessionExpiredRedirect: () => false,
}));

describe("CoachesSection", () => {
  afterEach(cleanup);

  it("lists assigned coach summaries without email", () => {
    coachesQuery.data = {
      coaches: [
        {
          id: "0f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c",
          username: "coach_1",
          role: "coach",
          codeforcesHandle: "coach_cf",
          isVerified: true,
          createdAt: "2026-01-02T10:15:00.000Z",
          displayName: "Coach One",
          bio: "Helps students",
          links: {
            website: null,
            github: "https://github.com/coach_1",
            linkedin: null,
            twitter: null,
            codeforces: null,
          },
          avatarUrl: null,
        },
      ],
    };
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <CoachesSection />
      </I18nProvider>,
    );

    expect(screen.getByRole("heading", { name: "Assigned coaches" })).toBeInTheDocument();
    expect(screen.getByText("Coach One")).toBeInTheDocument();
    expect(screen.getByText("@coach_1")).toBeInTheDocument();
    expect(screen.getByText("coach_cf")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/coach_1",
    );
  });

  it("shows an empty state when no coach is assigned", () => {
    coachesQuery.data = { coaches: [] };
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <CoachesSection />
      </I18nProvider>,
    );

    expect(screen.getByText("No coach assigned yet")).toBeInTheDocument();
  });
});

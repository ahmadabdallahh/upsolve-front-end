import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ApiError } from "@/lib/api/client";
import { contestDetailFixture } from "@/test/fixtures/contests";
import { ContestDetailView } from "./contest-detail-view";
import en from "@/messages/en.json";

const state = vi.hoisted(() => ({
  query: {
    data: undefined as undefined | { handle: string; contest: typeof contestDetailFixture },
    isPending: false,
    isError: false,
    error: null as unknown,
    isFetching: false,
    refetch: vi.fn(),
  },
}));

vi.mock("../hooks", () => ({
  useSessionExpiredRedirect: () => false,
  useContestQuery: () => state.query,
}));

function renderView(handleParam?: string) {
  return render(
    <I18nProvider initialLocale="en" initialMessages={en}>
      <ContestDetailView contestId="1900" handleParam={handleParam} />
    </I18nProvider>,
  );
}

describe("ContestDetailView", () => {
  afterEach(() => {
    cleanup();
    state.query.data = undefined;
    state.query.isError = false;
    state.query.error = null;
    state.query.isPending = false;
  });

  it("renders the full deterministic contest analysis and cutoff warning", () => {
    state.query.data = { handle: "tourist", contest: contestDetailFixture };
    renderView("tourist");

    expect(
      screen.getByRole("heading", { name: "Codeforces Round 900 (Div. 1)" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to contests" })).toHaveAttribute(
      "href",
      "/contests?handle=tourist",
    );
    expect(screen.getByText("Approximate window")).toBeInTheDocument();
    expect(
      screen.getByText(/Approximate window: contest metadata was unavailable/),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Contest performance" })).toBeInTheDocument();
    expect(screen.getByText("33%")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Problems left on the table" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Problem-by-problem breakdown" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Contest problems table" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Missed opportunities table" })).toBeInTheDocument();
    expect(screen.getByText("1900:A")).toBeInTheDocument();
    expect(screen.getAllByText("1900:B").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Upsolved").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Medium").length).toBeGreaterThan(0);
  });

  it("shows a contest-not-found error with retry and back link", () => {
    state.query.isError = true;
    state.query.error = new ApiError("missing", 404, "CONTEST_NOT_FOUND");
    renderView();

    expect(screen.getByRole("heading", { name: "Contest not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to contests" })).toHaveAttribute(
      "href",
      "/contests",
    );
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});

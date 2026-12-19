import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ApiError } from "@/lib/api/client";
import { contestSummaryFixture } from "@/test/fixtures/contests";
import { ContestsView } from "./contests-view";
import en from "@/messages/en.json";

const routerPush = vi.fn();
const state = vi.hoisted(() => ({
  session: {
    data: { codeforcesHandle: "tourist" } as { codeforcesHandle?: string | null } | undefined,
    isPending: false,
  },
  query: {
    data: undefined as
      | undefined
      | {
          pages: Array<{
            handle: string;
            contests: (typeof contestSummaryFixture)[];
            nextCursor: string | null;
          }>;
        },
    isPending: false,
    isError: false,
    error: null as unknown,
    isFetching: false,
    isPendingNext: false,
    hasNextPage: false,
    isFetchingNextPage: false,
    isFetchNextPageError: false,
    refetch: vi.fn(),
    fetchNextPage: vi.fn(),
  },
  enabled: true,
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: routerPush }) }));
vi.mock("@/features/auth/hooks", () => ({ useSessionQuery: () => state.session }));
vi.mock("../hooks", () => ({
  useSessionExpiredRedirect: () => false,
  useContestsQuery: (_handle: string | undefined, enabled = true) => {
    state.enabled = enabled;
    return state.query;
  },
}));

function renderView(handleParam?: string) {
  return render(
    <I18nProvider initialLocale="en" initialMessages={en}>
      <ContestsView handleParam={handleParam} />
    </I18nProvider>,
  );
}

describe("ContestsView", () => {
  afterEach(() => {
    cleanup();
    routerPush.mockClear();
    state.session = { data: { codeforcesHandle: "tourist" }, isPending: false };
    state.query.data = undefined;
    state.query.isError = false;
    state.query.error = null;
    state.query.isPending = false;
    state.enabled = true;
  });

  it("prefills the URL handle, lists contests, and preserves handle in detail links", () => {
    state.query.data = {
      pages: [{ handle: "tourist", contests: [contestSummaryFixture], nextCursor: null }],
    };
    renderView("tourist");

    expect(screen.getByRole("textbox", { name: "Codeforces handle" })).toHaveValue("tourist");
    expect(screen.getByText("Codeforces Round 900 (Div. 1)")).toBeInTheDocument();
    expect(screen.getByText("Handle: tourist")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View analysis" })).toHaveAttribute(
      "href",
      "/contests/1900?handle=tourist",
    );
  });

  it("validates and submits a handle override to the URL", async () => {
    const user = userEvent.setup();
    state.session = { data: { codeforcesHandle: null }, isPending: false };
    renderView();

    expect(state.enabled).toBe(false);
    expect(screen.getByText("No handle selected")).toBeInTheDocument();

    const input = screen.getByRole("textbox", { name: "Codeforces handle" });
    await user.type(input, "ab");
    await user.click(screen.getByRole("button", { name: "Load contests" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter at least 3 characters.");

    await user.clear(input);
    await user.type(input, "new_handle");
    await user.click(screen.getByRole("button", { name: "Load contests" }));

    await waitFor(() => expect(routerPush).toHaveBeenCalledWith("/contests?handle=new_handle"));
  });

  it("shows localized upstream timeout errors with retry", () => {
    state.query.isError = true;
    state.query.error = new ApiError("timed out", 504, "CODEFORCES_TIMEOUT");
    renderView("tourist");

    expect(
      screen.getByRole("heading", { name: "Codeforces request timed out" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});

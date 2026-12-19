import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { PREFERENCES_STORAGE_KEY } from "@/lib/preferences";
import { ApiError } from "@/lib/api/client";
import { AnalysisHistory } from "./analysis-history";
import { useAnalysisHistory } from "../hooks";

const sessionExpired = vi.hoisted(() => vi.fn((error: unknown) => error instanceof ApiError && error.status === 401));

vi.mock("../hooks", () => ({
  useAnalysisHistory: vi.fn(),
  useDeleteAnalysisMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("@/features/auth/hooks", () => ({
  useSessionExpiredRedirect: sessionExpired,
}));

const mockHistory = vi.mocked(useAnalysisHistory);

const baseQuery = {
  data: undefined,
  error: null,
  isLoading: false,
  isError: false,
  isFetching: false,
  refetch: vi.fn(),
  hasNextPage: false,
  fetchNextPage: vi.fn(),
  isFetchingNextPage: false,
  isFetchNextPageError: false,
} as unknown as ReturnType<typeof useAnalysisHistory>;

function renderHistory() {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nProvider initialLocale="en">
        <AnalysisHistory />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe("AnalysisHistory filters", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/dashboard");
    mockHistory.mockReturnValue(baseQuery);
  });

  afterEach(() => {
    cleanup();
    sessionExpired.mockClear();
    window.history.replaceState(null, "", "/dashboard");
  });

  it("restores filters from the URL and passes them to the hook", async () => {
    window.history.replaceState(null, "", "/dashboard?status=completed&handle=tourist");
    renderHistory();

    expect(mockHistory.mock.calls[0][0]).toEqual({ status: "completed", handle: "tourist" });
    expect(mockHistory).toHaveBeenLastCalledWith({ status: "completed", handle: "tourist" });
    expect(screen.getByLabelText("Status")).toHaveValue("completed");
    expect(screen.getByLabelText("Codeforces handle")).toHaveValue("tourist");
  });

  it("uses the saved defaultAnalysisStatus when the URL has no status", () => {
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify({
      theme: "dark",
      language: "en",
      timezone: "UTC",
      dateFormat: "mdy",
      defaultLandingPage: "dashboard",
      tableDensity: "comfortable",
      defaultAnalysisStatus: "failed",
    }));
    renderHistory();
    expect(mockHistory.mock.calls[0][0]).toEqual({ status: "failed", handle: undefined });
    window.localStorage.removeItem(PREFERENCES_STORAGE_KEY);
  });

  it("ignores an invalid handle from the URL", async () => {
    window.history.replaceState(null, "", "/dashboard?status=completed&handle=ab");
    renderHistory();

    await waitFor(() => expect(mockHistory).toHaveBeenLastCalledWith({ status: "completed", handle: undefined }));
    expect(screen.getByLabelText("Codeforces handle")).toHaveValue("");
  });

  it("restores filters on popstate", async () => {
    renderHistory();
    expect(mockHistory).toHaveBeenLastCalledWith({ status: undefined, handle: undefined });

    window.history.replaceState(null, "", "/dashboard?status=failed&handle=tourist");
    window.dispatchEvent(new PopStateEvent("popstate"));

    await waitFor(() => expect(mockHistory).toHaveBeenLastCalledWith({ status: "failed", handle: "tourist" }));
    expect(screen.getByLabelText("Status")).toHaveValue("failed");
    expect(screen.getByLabelText("Codeforces handle")).toHaveValue("tourist");
  });

  it("applies filters to the hook and persists them in the URL", async () => {
    const user = userEvent.setup();
    const pushSpy = vi.spyOn(window.history, "pushState");
    renderHistory();
    expect(mockHistory).toHaveBeenLastCalledWith({ status: undefined, handle: undefined });

    await user.selectOptions(screen.getByLabelText("Status"), "failed");
    await user.type(screen.getByLabelText("Codeforces handle"), "tourist");
    await user.click(screen.getByRole("button", { name: "Apply filters" }));

    await waitFor(() => expect(mockHistory).toHaveBeenLastCalledWith({ status: "failed", handle: "tourist" }));
    expect(window.location.search).toBe("?status=failed&handle=tourist");
    expect(pushSpy).toHaveBeenCalled();
  });

  it("rejects an invalid handle before applying", async () => {
    const user = userEvent.setup();
    renderHistory();

    await user.type(screen.getByLabelText("Codeforces handle"), "ab");
    await user.click(screen.getByRole("button", { name: "Apply filters" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Could not apply filters");
    expect(window.location.search).toBe("");
  });

  it("resets filters and URL and shows the filtered empty state", async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, "", "/dashboard?status=completed");
    renderHistory();

    await waitFor(() => expect(mockHistory).toHaveBeenLastCalledWith({ status: "completed", handle: undefined }));
    expect(screen.getByText("No matching analyses")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset" }));

    await waitFor(() => expect(window.location.search).toBe(""));
    expect(mockHistory).toHaveBeenLastCalledWith({ status: undefined, handle: undefined });
    expect(await screen.findByText("No analyses yet")).toBeInTheDocument();
  });

  it("keeps loaded rows and shows the load-more error when a next page fails", () => {
    mockHistory.mockReturnValue({
      ...baseQuery,
      data: {
        pages: [
          {
            analyses: [
              {
                id: "c4721c7d-5b90-4743-8db9-7ab3dfd95754",
                codeforcesUsername: "tourist",
                status: "completed",
                createdAt: "2026-01-03T10:15:00.000Z",
              },
            ],
            nextCursor: "next",
          },
        ],
      },
      isError: true,
      error: new ApiError("Page failed", 500, "INTERNAL_ERROR"),
      hasNextPage: true,
      isFetchNextPageError: true,
    } as unknown as ReturnType<typeof useAnalysisHistory>);
    renderHistory();

    expect(screen.getByRole("heading", { name: "tourist" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load more analyses.");
    expect(screen.getByRole("button", { name: "Load more" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Could not load analysis history" })).not.toBeInTheDocument();
  });

  it("hands a 401 error to the session-expired redirect hook", () => {
    const error = new ApiError("Unauthorized", 401, "UNAUTHORIZED");
    mockHistory.mockReturnValue({
      ...baseQuery,
      isError: true,
      error,
    } as unknown as ReturnType<typeof useAnalysisHistory>);
    renderHistory();

    expect(sessionExpired).toHaveBeenCalledWith(error);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

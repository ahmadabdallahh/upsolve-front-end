import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ReportView } from "./report-view";
import en from "@/messages/en.json";

const analysisId = "c4721c7d-5b90-4743-8db9-7ab3dfd95754";
const mocks = vi.hoisted(() => ({
  refetch: vi.fn(),
  cancelAnalysis: vi.fn(),
  replace: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  toastInfo: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, push: vi.fn() }),
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError, info: mocks.toastInfo },
}));
vi.mock("@/features/auth/hooks", () => ({
  useSessionQuery: () => ({ refetch: vi.fn() }),
}));
vi.mock("@/features/analysis/hooks", () => ({
  useAnalysis: () => ({
    isPending: false,
    isError: false,
    isFetching: false,
    error: null,
    refetch: mocks.refetch,
    data: {
      id: analysisId,
      codeforcesUsername: "tourist",
      status: "processing",
      errorCode: null,
      startedAt: "2026-01-03T10:15:01.000Z",
      completedAt: null,
      createdAt: "2026-01-03T10:15:00.000Z",
      fullContent: null,
    },
  }),
}));
vi.mock("@/features/analysis/api", () => ({ cancelAnalysis: mocks.cancelAnalysis }));

function renderView() {
  return render(
    <I18nProvider initialLocale="en" initialMessages={en}>
      <ReportView analysisId={analysisId} />
    </I18nProvider>,
  );
}

describe("ReportView cancel", () => {
  beforeEach(() => {
    mocks.refetch.mockReset();
    mocks.cancelAnalysis.mockReset();
    mocks.replace.mockReset();
    mocks.toastSuccess.mockReset();
    mocks.toastError.mockReset();
    mocks.toastInfo.mockReset();
  });
  afterEach(cleanup);

  it("cancels an in-progress report and refreshes it", async () => {
    const user = userEvent.setup();
    mocks.cancelAnalysis.mockResolvedValueOnce({ analysisId, status: "cancelled" });
    renderView();

    await user.click(screen.getByRole("button", { name: "Cancel analysis" }));

    await waitFor(() => expect(mocks.cancelAnalysis).toHaveBeenCalledWith(analysisId));
    await waitFor(() => expect(mocks.refetch).toHaveBeenCalled());
    expect(mocks.toastSuccess).toHaveBeenCalled();
  });

  it("handles 409 ANALYSIS_NOT_ACTIVE by refreshing the terminal report", async () => {
    const user = userEvent.setup();
    const { ApiError } = await import("@/lib/api/client");
    mocks.cancelAnalysis.mockRejectedValueOnce(
      new ApiError("Not active", 409, "ANALYSIS_NOT_ACTIVE"),
    );
    renderView();

    await user.click(screen.getByRole("button", { name: "Cancel analysis" }));

    await waitFor(() => expect(mocks.toastInfo).toHaveBeenCalled());
    expect(mocks.refetch).toHaveBeenCalled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

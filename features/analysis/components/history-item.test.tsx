import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import type { AnalysisHistoryItem as HistoryItem } from "@/lib/api/contracts";
import en from "@/messages/en.json";
import { AnalysisHistoryItem } from "./history-item";

const toastState = vi.hoisted(() => ({
  toast: vi.fn(() => "toast-1"),
  success: vi.fn(),
  dismiss: vi.fn(),
}));

const deleteMock = vi.hoisted(() => ({
  mutateAsync: vi.fn(async () => undefined),
  isPending: false,
}));

vi.mock("sonner", () => ({
  toast: Object.assign(toastState.toast, {
    success: toastState.success,
    dismiss: toastState.dismiss,
  }),
}));
vi.mock("../hooks", () => ({
  useDeleteAnalysisMutation: () => deleteMock,
}));
vi.mock("@/features/auth/hooks", () => ({
  useSessionExpiredRedirect: vi.fn(),
}));

const item: HistoryItem = {
  id: "11111111-1111-4111-8111-111111111111",
  codeforcesUsername: "tourist",
  status: "completed",
  selection: null,
  startedAt: null,
  completedAt: null,
  createdAt: "2026-01-03T10:15:00.000Z",
};

function renderItem() {
  return render(
    <I18nProvider initialLocale="en" initialMessages={en}>
      <AnalysisHistoryItem item={item} />
    </I18nProvider>,
  );
}

function startDeferredDelete() {
  fireEvent.click(screen.getByRole("button", { name: "Delete analysis for tourist" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
  const options = (
    toastState.toast.mock.calls[0] as unknown as [
      string,
      { action: { label: string; onClick: () => void }; duration: number },
    ]
  )[1];
  return options;
}

describe("AnalysisHistoryItem delete undo", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    toastState.toast.mockClear();
    toastState.success.mockClear();
    toastState.dismiss.mockClear();
    deleteMock.mutateAsync.mockClear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("matches the undo toast duration to the delete timer", () => {
    renderItem();
    const options = startDeferredDelete();
    expect(options.duration).toBe(5000);
    expect(options.action.label).toBe("Undo");
  });

  it("still commits the delete after the item unmounts", async () => {
    const { unmount } = renderItem();
    startDeferredDelete();
    unmount();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(deleteMock.mutateAsync).toHaveBeenCalledWith(item.id);
    expect(toastState.dismiss).toHaveBeenCalledWith("toast-1");
  });

  it("cancels the delete when undo is clicked before commit", async () => {
    renderItem();
    const options = startDeferredDelete();
    act(() => options.action.onClick());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(deleteMock.mutateAsync).not.toHaveBeenCalled();
    expect(toastState.success).toHaveBeenCalledWith("Restored.");
  });

  it("does not report restored when undo is clicked after commit", async () => {
    renderItem();
    const options = startDeferredDelete();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(deleteMock.mutateAsync).toHaveBeenCalledWith(item.id);
    act(() => options.action.onClick());
    expect(toastState.success).not.toHaveBeenCalled();
  });
});

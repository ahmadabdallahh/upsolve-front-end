import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ApiError } from "@/lib/api/client";
import type { Analysis } from "@/lib/api/contracts";
import { ScopedReportView } from "./scoped-report-view";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("./report-content", () => ({
  ReportContent: () => <div>scoped report</div>,
}));
vi.mock("@/features/auth/hooks", () => ({
  useSessionQuery: () => ({ refetch: vi.fn() }),
}));
vi.mock("@/features/rbac/helpers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/rbac/helpers")>();
  return { ...actual, downloadBlob: vi.fn() };
});

const baseProps = {
  analysis: undefined as Analysis | undefined,
  isPending: false,
  isError: true,
  error: undefined as unknown,
  refetch: vi.fn(),
  isFetching: false,
  backHref: "/admin",
  backLabel: "Back to admin console",
  role: "admin" as const,
  exportBlob: vi.fn(),
};

function renderView(overrides: Partial<typeof baseProps> = {}) {
  return render(
    <I18nProvider initialLocale="en">
      <ScopedReportView {...baseProps} {...overrides} />
    </I18nProvider>,
  );
}

describe("ScopedReportView", () => {
  afterEach(cleanup);

  it("shows the hidden not-found panel with the scoped back link", () => {
    renderView({ error: new ApiError("Not found", 404, "NOT_FOUND") });
    expect(screen.getByRole("heading", { name: "Not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to admin console" })).toHaveAttribute("href", "/admin");
  });

  it("shows a forbidden panel when the API rejects the role", () => {
    renderView({ error: new ApiError("Forbidden", 403, "FORBIDDEN") });
    expect(screen.getByRole("heading", { name: "Wrong role for this page" })).toBeInTheDocument();
  });

  it("renders a loading skeleton while the report is pending", () => {
    renderView({ isPending: true, isError: false });
    expect(screen.getByRole("status", { name: "Loading report" })).toBeInTheDocument();
  });

  it("offers Markdown, CSV, and PDF export for a ready report", async () => {
    const exportBlob = vi.fn().mockResolvedValue(new Blob(["file"]));
    const user = userEvent.setup();
    renderView({
      analysis: {
        id: "3f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c",
        codeforcesUsername: "tourist",
        status: "completed",
        startedAt: "2026-01-03T10:15:01.000Z",
        completedAt: "2026-01-03T10:16:00.000Z",
        createdAt: "2026-01-03T10:15:00.000Z",
        errorCode: null,
        fullContent: {} as Analysis["fullContent"],
      },
      isError: false,
      exportBlob,
    });

    expect(screen.getByRole("button", { name: "Export Markdown" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Export CSV" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Export PDF" }));
    await waitFor(() => expect(exportBlob).toHaveBeenCalledWith("pdf"));
  });
});

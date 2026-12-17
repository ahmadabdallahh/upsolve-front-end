import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ApiError } from "@/lib/api/client";
import { ScopedReportView } from "./scoped-report-view";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/features/auth/hooks", () => ({
  useSessionQuery: () => ({ refetch: vi.fn() }),
}));

const baseProps = {
  analysis: undefined,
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
});

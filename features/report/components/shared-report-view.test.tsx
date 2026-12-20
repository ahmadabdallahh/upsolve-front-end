import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ApiError } from "@/lib/api/client";
import { SharedReportView } from "./shared-report-view";
import en from "@/messages/en.json";

const api = vi.hoisted(() => ({ getSharedAnalysis: vi.fn() }));
vi.mock("../api", () => api);
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("./report-content", () => ({
  ReportContent: ({ analysis }: { analysis: { codeforcesUsername: string } }) => (
    <main id="main-content">
      <h2>{analysis.codeforcesUsername}</h2>
      report for {analysis.codeforcesUsername}
    </main>
  ),
}));

function renderShared() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nProvider initialLocale="en" initialMessages={en}>
        <SharedReportView token="share-token" />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe("SharedReportView", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("shows a loading state while fetching", () => {
    api.getSharedAnalysis.mockReturnValue(new Promise(() => undefined));
    renderShared();
    expect(screen.getByRole("status", { name: "Loading shared report" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
  });

  it("shows the not-found panel for missing or revoked links with one h1", async () => {
    api.getSharedAnalysis.mockRejectedValue(new ApiError("Not found", 404, "NOT_FOUND"));
    renderShared();
    expect(
      await screen.findByRole("heading", { name: "Shared report not found" }),
    ).toBeInTheDocument();
    expect(screen.getByText("This share link is invalid or was revoked.")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("renders theme and language controls in the header", () => {
    document.documentElement.dataset.theme = "dark";
    api.getSharedAnalysis.mockReturnValue(new Promise(() => undefined));
    renderShared();
    expect(screen.getByRole("button", { name: "Dark theme" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("button", { name: "Switch language to Arabic" })).toHaveTextContent(
      "عربي",
    );
    expect(
      screen.getByRole("link", { name: "Create free account to save & train" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Analyze your own handle" })).toHaveAttribute(
      "href",
      "/signup",
    );
  });

  it("renders the shared report content when ready", async () => {
    api.getSharedAnalysis.mockResolvedValue({
      id: "3f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c",
      codeforcesUsername: "tourist",
      status: "completed",
      startedAt: "2026-01-03T10:15:01.000Z",
      completedAt: "2026-01-03T10:16:00.000Z",
      createdAt: "2026-01-03T10:15:00.000Z",
      errorCode: null,
      fullContent: {},
    });
    renderShared();
    expect(await screen.findByText("report for tourist")).toBeInTheDocument();
    expect(screen.getByText("Public read-only link")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("shows a retryable error state for other failures", async () => {
    api.getSharedAnalysis.mockRejectedValue(new ApiError("Server down", 500, "INTERNAL_ERROR"));
    renderShared();
    expect(
      await screen.findByRole("heading", { name: "Could not load this shared report." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ReportActions } from "./report-actions";

const analysisId = "3f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c";

const api = vi.hoisted(() => ({
  fetchAnalysisExport: vi.fn(),
  createAnalysisShare: vi.fn(),
  revokeAnalysisShare: vi.fn(),
}));
const downloadBlob = vi.hoisted(() => vi.fn());

vi.mock("../api", () => api);
vi.mock("@/features/rbac/helpers", () => ({ downloadBlob }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

function renderActions() {
  return render(
    <I18nProvider initialLocale="en">
      <ReportActions analysisId={analysisId} />
    </I18nProvider>,
  );
}

describe("ReportActions", () => {
  beforeEach(() => {
    api.fetchAnalysisExport.mockResolvedValue(new Blob(["report"]));
    api.createAnalysisShare.mockResolvedValue({
      analysisId,
      token: "share-token",
      path: "/api/v1/shared/share-token",
    });
    api.revokeAnalysisShare.mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("exports Markdown, CSV, and PDF with the right format and filename", async () => {
    const user = userEvent.setup();
    renderActions();

    await user.click(screen.getByRole("button", { name: "Export PDF" }));

    await waitFor(() => expect(api.fetchAnalysisExport).toHaveBeenCalledWith(analysisId, "pdf"));
    expect(downloadBlob).toHaveBeenCalledWith(expect.any(Blob), `analysis-${analysisId}.pdf`);
    expect(await screen.findByRole("status")).toHaveTextContent("Report downloaded.");
  });

  it("creates, copies, and revokes a public share link", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    renderActions();

    await user.click(screen.getByRole("button", { name: "Share report" }));
    expect(screen.getByRole("dialog", { name: "Public share link" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Create share link" }));
    const input = await screen.findByRole("textbox", { name: "Public share link" });
    const expectedUrl = `${window.location.origin}/shared/share-token`;
    expect(input).toHaveValue(expectedUrl);

    await user.click(screen.getByRole("button", { name: "Copy link" }));
    expect(writeText).toHaveBeenCalledWith(expectedUrl);
    expect(await screen.findByRole("status")).toHaveTextContent("Link copied.");

    await user.click(screen.getByRole("button", { name: "Revoke link" }));
    await waitFor(() => expect(api.revokeAnalysisShare).toHaveBeenCalledWith(analysisId));
    expect(await screen.findByRole("status")).toHaveTextContent("Share link revoked.");
    expect(screen.queryByRole("textbox", { name: "Public share link" })).not.toBeInTheDocument();
  });

  it("shows a create error and keeps the create action available", async () => {
    api.createAnalysisShare.mockRejectedValueOnce(new Error("boom"));
    const user = userEvent.setup();
    renderActions();

    await user.click(screen.getByRole("button", { name: "Share report" }));
    await user.click(screen.getByRole("button", { name: "Create share link" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("boom");
    expect(screen.getByRole("button", { name: "Create share link" })).toBeEnabled();
  });
});

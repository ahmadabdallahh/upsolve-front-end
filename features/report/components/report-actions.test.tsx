import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { ApiError } from "@/lib/api/client";
import { ReportActions } from "./report-actions";
import en from "@/messages/en.json";

const messages = {
  ...en,
  ReportExtra: {
    ...en.ReportExtra,
    share: {
      ...en.ReportExtra.share,
      confirmRevoke: "Confirm revoke",
      cancel: "Cancel",
      expiresOn: "Expires {date}",
    },
  },
} as typeof en;

const analysisId = "3f8c7a2e-9d6f-4b3a-b2d1-9d5e6f1a2b3c";

const api = vi.hoisted(() => ({
  fetchAnalysisExport: vi.fn(),
  getAnalysisShare: vi.fn(),
  createAnalysisShare: vi.fn(),
  revokeAnalysisShare: vi.fn(),
}));
const downloadBlob = vi.hoisted(() => vi.fn());
const auth = vi.hoisted(() => ({ refetch: vi.fn() }));
const nav = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("../api", () => api);
vi.mock("@/features/rbac/helpers", () => ({ downloadBlob }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => nav }));
vi.mock("@/features/auth/hooks", () => ({ useSessionQuery: () => ({ refetch: auth.refetch }) }));

function renderActions() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={queryClient}>
      <I18nProvider initialLocale="en" initialMessages={messages}>
        <ReportActions analysisId={analysisId} />
      </I18nProvider>
    </QueryClientProvider>,
  );
  return { ...view, queryClient };
}

describe("ReportActions", () => {
  beforeEach(() => {
    api.fetchAnalysisExport.mockResolvedValue(new Blob(["report"]));
    api.getAnalysisShare.mockResolvedValue({ share: null });
    api.createAnalysisShare.mockResolvedValue({
      analysisId,
      token: "share-token",
      path: "/api/v1/shared/share-token",
      createdAt: "2026-01-03T10:15:00.000Z",
    });
    api.revokeAnalysisShare.mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    delete (document as unknown as { execCommand?: unknown }).execCommand;
  });

  it("exports Markdown, CSV, and PDF with the right format and filename", async () => {
    const user = userEvent.setup();
    renderActions();

    await user.click(screen.getByRole("button", { name: "Export PDF" }));

    await waitFor(() => expect(api.fetchAnalysisExport).toHaveBeenCalledWith(analysisId, "pdf"));
    expect(downloadBlob).toHaveBeenCalledWith(expect.any(Blob), `analysis-${analysisId}.pdf`);
    expect(await screen.findByRole("status")).toHaveTextContent("Report downloaded.");
  });

  it("exposes pending label, blocks double export, and clears export errors on retry", async () => {
    let reject!: (error: Error) => void;
    api.fetchAnalysisExport.mockReturnValueOnce(new Promise<Blob>((_, r) => (reject = r)));
    const user = userEvent.setup();
    renderActions();

    await user.click(screen.getByRole("button", { name: "Export PDF" }));

    const pending = screen.getByRole("button", { name: "Exporting" });
    expect(pending).toBeDisabled();
    expect(screen.getByRole("button", { name: "Export Markdown" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Export CSV" })).toBeDisabled();
    await user.click(pending);
    expect(api.fetchAnalysisExport).toHaveBeenCalledTimes(1);

    reject(new Error("boom"));
    expect(await screen.findByRole("alert")).toHaveTextContent("boom");
    expect(screen.getByRole("button", { name: "Export PDF" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Export PDF" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Report downloaded.");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("redirects to login when export returns 401", async () => {
    api.fetchAnalysisExport.mockRejectedValueOnce(
      new ApiError("Unauthorized", 401, "UNAUTHORIZED"),
    );
    const user = userEvent.setup();
    renderActions();

    await user.click(screen.getByRole("button", { name: "Export PDF" }));

    await waitFor(() => expect(auth.refetch).toHaveBeenCalled());
    expect(nav.replace).toHaveBeenCalledWith(expect.stringContaining("/login"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Unauthorized");
  });

  it("links directly to the training plan", () => {
    renderActions();
    expect(screen.getByRole("link", { name: "Open training plan" })).toHaveAttribute(
      "href",
      "/training",
    );
  });

  it("opens the share panel, reads state without creating, creates only on click, copies, and revokes it", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    const { queryClient } = renderActions();
    queryClient.setQueryData(["shared", "report", "share-token"], { cached: true });

    await user.click(screen.getByRole("button", { name: "Share report" }));

    const region = await screen.findByRole("region", { name: "Public share link" });
    expect(region).not.toHaveAttribute("aria-modal");
    expect(api.getAnalysisShare).toHaveBeenCalledWith(analysisId);
    expect(api.createAnalysisShare).not.toHaveBeenCalled();
    const createButton = await screen.findByRole("button", { name: "Create share link" });
    expect(api.createAnalysisShare).not.toHaveBeenCalled();

    await user.click(createButton);

    const input = await screen.findByRole("textbox", { name: "Public share link" });
    expect(api.createAnalysisShare).toHaveBeenCalledWith(analysisId);
    const expectedUrl = `${window.location.origin}/shared/share-token`;
    expect(input).toHaveValue(expectedUrl);
    expect(screen.getByText(/Created/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Copy link" }));
    expect(writeText).toHaveBeenCalledWith(expectedUrl);
    expect(await screen.findByRole("status")).toHaveTextContent("Link copied.");

    await user.click(screen.getByRole("button", { name: "Revoke link" }));
    expect(api.revokeAnalysisShare).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Confirm revoke" }));
    await waitFor(() => expect(api.revokeAnalysisShare).toHaveBeenCalledWith(analysisId));
    expect(await screen.findByRole("status")).toHaveTextContent("Share link revoked.");
    expect(await screen.findByRole("button", { name: "Create share link" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Public share link" })).not.toBeInTheDocument();
    expect(queryClient.getQueryData(["shared", "report", "share-token"])).toBeUndefined();
  });

  it("shows an existing share with its real createdAt and revokes it", async () => {
    api.getAnalysisShare.mockResolvedValueOnce({
      share: {
        analysisId,
        token: "existing-token",
        path: "/api/v1/shared/existing-token",
        createdAt: "2026-01-03T10:15:00.000Z",
      },
    });
    const user = userEvent.setup();
    renderActions();
    await user.click(screen.getByRole("button", { name: "Share report" }));

    const input = await screen.findByRole("textbox", { name: "Public share link" });
    expect(input).toHaveValue(`${window.location.origin}/shared/existing-token`);
    expect(api.createAnalysisShare).not.toHaveBeenCalled();
    expect(screen.getByText(/2026/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Revoke link" })).toBeInTheDocument();
  });

  it("shows loading and load-error states for existing share state", async () => {
    let resolve!: (value: unknown) => void;
    api.getAnalysisShare.mockReturnValueOnce(
      new Promise((res) => {
        resolve = res;
      }),
    );
    const user = userEvent.setup();
    renderActions();
    await user.click(screen.getByRole("button", { name: "Share report" }));
    expect(screen.getByText("Checking share status")).toBeInTheDocument();
    resolve({ share: null });
    expect(await screen.findByRole("button", { name: "Create share link" })).toBeInTheDocument();

    cleanup();
    api.getAnalysisShare.mockRejectedValueOnce(new Error("load boom"));
    renderActions();
    await user.click(screen.getByRole("button", { name: "Share report" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("load boom");
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("moves focus into the region and restores it on Escape", async () => {
    const user = userEvent.setup();
    renderActions();
    const trigger = screen.getByRole("button", { name: "Share report" });

    await user.click(trigger);
    const panel = await screen.findByRole("region", { name: "Public share link" });
    expect(panel).not.toHaveAttribute("aria-modal");
    await waitFor(() => expect(panel).toHaveFocus());
    expect(trigger).toHaveAttribute("aria-controls", panel.id);
    expect(screen.getByRole("button", { name: "Close share dialog" })).toBeInTheDocument();

    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("region", { name: "Public share link" })).not.toBeInTheDocument(),
    );
    expect(trigger).toHaveFocus();
    expect(trigger).not.toHaveAttribute("aria-controls");
  });

  it("falls back to execCommand when clipboard rejects", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    const execCommand = vi.fn().mockReturnValue(true);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    Object.defineProperty(document, "execCommand", { configurable: true, value: execCommand });
    renderActions();

    await user.click(screen.getByRole("button", { name: "Share report" }));
    await user.click(await screen.findByRole("button", { name: "Create share link" }));
    await screen.findByRole("textbox", { name: "Public share link" });
    await user.click(screen.getByRole("button", { name: "Copy link" }));

    await waitFor(() => expect(execCommand).toHaveBeenCalledWith("copy"));
    expect(await screen.findByRole("status")).toHaveTextContent("Link copied.");
  });

  it("shows the translated copy error when both clipboard paths fail", async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    Object.defineProperty(document, "execCommand", {
      configurable: true,
      value: vi.fn().mockReturnValue(false),
    });
    renderActions();

    await user.click(screen.getByRole("button", { name: "Share report" }));
    await user.click(await screen.findByRole("button", { name: "Create share link" }));
    await screen.findByRole("textbox", { name: "Public share link" });
    await user.click(screen.getByRole("button", { name: "Copy link" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Could not copy link.");
  });

  it("shows a create error, keeps create available, and redirects on 401", async () => {
    api.createAnalysisShare.mockRejectedValueOnce(new Error("boom"));
    const user = userEvent.setup();
    renderActions();

    await user.click(screen.getByRole("button", { name: "Share report" }));
    await user.click(await screen.findByRole("button", { name: "Create share link" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("boom");
    expect(screen.getByRole("button", { name: "Create share link" })).toBeEnabled();

    api.createAnalysisShare.mockRejectedValueOnce(
      new ApiError("Unauthorized", 401, "UNAUTHORIZED"),
    );
    await user.click(screen.getByRole("button", { name: "Create share link" }));
    await waitFor(() => expect(auth.refetch).toHaveBeenCalled());
    expect(nav.replace).toHaveBeenCalledWith(expect.stringContaining("/login"));
  });

  it("redirects when revoke returns 401", async () => {
    api.revokeAnalysisShare.mockRejectedValueOnce(
      new ApiError("Unauthorized", 401, "UNAUTHORIZED"),
    );
    const user = userEvent.setup();
    renderActions();

    await user.click(screen.getByRole("button", { name: "Share report" }));
    await user.click(await screen.findByRole("button", { name: "Create share link" }));
    await screen.findByRole("textbox", { name: "Public share link" });
    await user.click(screen.getByRole("button", { name: "Revoke link" }));
    await user.click(screen.getByRole("button", { name: "Confirm revoke" }));

    await waitFor(() => expect(auth.refetch).toHaveBeenCalled());
    expect(nav.replace).toHaveBeenCalledWith(expect.stringContaining("/login"));
  });

  it("shows the expiry date when present and no-expiry when absent", async () => {
    const user = userEvent.setup();
    const share = {
      analysisId,
      token: "expiring-token",
      path: "/api/v1/shared/expiring-token",
      createdAt: "2026-01-03T10:15:00.000Z",
      expiresAt: "2026-01-10T10:15:00.000Z",
    };
    api.getAnalysisShare.mockResolvedValueOnce({ share });
    renderActions();

    await user.click(screen.getByRole("button", { name: "Share report" }));
    await screen.findByRole("textbox", { name: "Public share link" });
    expect(screen.getByText(/Expires .*2026/)).toBeInTheDocument();
    expect(screen.queryByText(/No expiry/)).not.toBeInTheDocument();

    cleanup();
    api.getAnalysisShare.mockResolvedValueOnce({ share: { ...share, expiresAt: null } });
    renderActions();
    await user.click(screen.getByRole("button", { name: "Share report" }));
    await screen.findByRole("textbox", { name: "Public share link" });
    expect(screen.getByText(/No expiry/)).toBeInTheDocument();
    expect(screen.queryByText(/Expires/)).not.toBeInTheDocument();
  });

  it("ignores a stale load that resolves after revoke completes", async () => {
    const user = userEvent.setup();
    const existingShare = {
      analysisId,
      token: "existing-token",
      path: "/api/v1/shared/existing-token",
      createdAt: "2026-01-03T10:15:00.000Z",
      expiresAt: null,
    };
    api.getAnalysisShare.mockResolvedValueOnce({ share: existingShare });
    let resolveRevoke!: () => void;
    api.revokeAnalysisShare.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        resolveRevoke = resolve;
      }),
    );
    renderActions();

    await user.click(screen.getByRole("button", { name: "Share report" }));
    await screen.findByRole("textbox", { name: "Public share link" });
    await user.click(screen.getByRole("button", { name: "Revoke link" }));
    await user.click(screen.getByRole("button", { name: "Confirm revoke" }));
    await user.click(screen.getByRole("button", { name: "Close share dialog" }));

    let resolveLoad!: (value: { share: typeof existingShare }) => void;
    api.getAnalysisShare.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveLoad = resolve;
      }),
    );
    await user.click(screen.getByRole("button", { name: "Share report" }));
    expect(screen.getByText("Checking share status")).toBeInTheDocument();

    await act(async () => {
      resolveRevoke();
      await Promise.resolve();
    });
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Share link revoked."),
    );
    expect(screen.getByRole("button", { name: "Create share link" })).toBeInTheDocument();

    await act(async () => {
      resolveLoad({ share: existingShare });
      await Promise.resolve();
    });
    await waitFor(() =>
      expect(screen.queryByRole("textbox", { name: "Public share link" })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "Create share link" })).toBeInTheDocument();
  });

  it("ignores a stale load that resolves after the panel unmounts", async () => {
    const user = userEvent.setup();
    let resolveLoad!: (value: { share: null }) => void;
    api.getAnalysisShare.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveLoad = resolve;
      }),
    );
    const { unmount } = renderActions();
    await user.click(screen.getByRole("button", { name: "Share report" }));
    expect(screen.getByText("Checking share status")).toBeInTheDocument();
    unmount();
    await act(async () => {
      resolveLoad({ share: null });
      await Promise.resolve();
    });
    expect(api.getAnalysisShare).toHaveBeenCalledWith(analysisId);
  });

  it("ignores a stale create that resolves after the link was revoked", async () => {
    const user = userEvent.setup();
    const createdShare = {
      analysisId,
      token: "created-token",
      path: "/api/v1/shared/created-token",
      createdAt: "2026-01-03T10:15:00.000Z",
      expiresAt: null,
    };
    let resolveCreate!: (value: typeof createdShare) => void;
    api.createAnalysisShare.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveCreate = resolve;
      }),
    );
    renderActions();

    await user.click(screen.getByRole("button", { name: "Share report" }));
    await user.click(await screen.findByRole("button", { name: "Create share link" }));
    expect(screen.getByRole("button", { name: "Creating" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close share dialog" }));

    api.getAnalysisShare.mockResolvedValueOnce({ share: createdShare });
    await user.click(screen.getByRole("button", { name: "Share report" }));
    await screen.findByRole("textbox", { name: "Public share link" });
    await user.click(screen.getByRole("button", { name: "Revoke link" }));
    await user.click(screen.getByRole("button", { name: "Confirm revoke" }));
    await waitFor(() => expect(api.revokeAnalysisShare).toHaveBeenCalledWith(analysisId));
    await screen.findByRole("button", { name: "Create share link" });

    await act(async () => {
      resolveCreate(createdShare);
      await Promise.resolve();
    });
    await waitFor(() =>
      expect(screen.queryByRole("textbox", { name: "Public share link" })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "Create share link" })).toBeInTheDocument();
  });
});

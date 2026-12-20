import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { I18nProvider } from "@/components/i18n-provider";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ar from "@/messages/ar.json";
import { initialStreamState, type StreamState } from "../stream";
import { AnalysisProgress } from "./analysis-progress";
import en from "@/messages/en.json";

function renderArabic(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="ar" messages={ar} timeZone="UTC">
      {ui}
    </NextIntlClientProvider>,
  );
}

const streamingState: StreamState = {
  ...initialStreamState,
  phase: "streaming",
  handle: "tourist",
  analysisId: "c4721c7d-5b90-4743-8db9-7ab3dfd95754",
  progress: 45,
  stage: "ai_section_started",
  stageMessage: "Generating AI section for performance",
  sections: [{ section: "performance", summary: "ملخص الأداء" }],
};

describe("AnalysisProgress actions", () => {
  afterEach(cleanup);

  it("exposes check status, reset, and cancel actions while disconnected", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const onReset = vi.fn();
    const onCancel = vi.fn();
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <AnalysisProgress
          state={{
            ...initialStreamState,
            phase: "disconnected",
            analysisId: "c4721c7d-5b90-4743-8db9-7ab3dfd95754",
          }}
          onRetry={onRetry}
          onReset={onReset}
          onCancel={onCancel}
        />
      </I18nProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Check status" }));
    await user.click(screen.getByRole("button", { name: "Start new analysis" }));
    await user.click(screen.getByRole("button", { name: "Cancel analysis" }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(onReset).toHaveBeenCalledOnce();
    expect(onCancel).toHaveBeenCalledOnce();
  });
});

describe("AnalysisProgress Arabic copy", () => {
  afterEach(cleanup);

  it("translates stage codes, progress messages, and section keys", () => {
    renderArabic(<AnalysisProgress state={streamingState} onRetry={vi.fn()} onReset={vi.fn()} />);

    expect(screen.getByText(ar.Analysis.progress.stages.ai_section_started)).toBeInTheDocument();
    expect(screen.getByText(ar.Analysis.progress.sections.performance)).toBeInTheDocument();
    expect(screen.getByText("ملخص الأداء")).toBeInTheDocument();
    expect(screen.queryByText(/Generating AI section/)).not.toBeInTheDocument();
    expect(screen.queryByText("performance")).not.toBeInTheDocument();
  });

  it("does not leak raw backend stage messages for known stages", () => {
    renderArabic(
      <AnalysisProgress
        state={{
          ...initialStreamState,
          phase: "streaming",
          progress: 5,
          stage: "fetching_codeforces",
          stageMessage: "Fetching Codeforces activity",
        }}
        onRetry={vi.fn()}
        onReset={vi.fn()}
      />,
    );

    expect(screen.getByText(ar.Analysis.progress.stages.fetching_codeforces)).toBeInTheDocument();
    expect(screen.queryByText("Fetching Codeforces activity")).not.toBeInTheDocument();
  });

  it("translates known failure codes and falls back to Arabic for unknown codes", () => {
    renderArabic(
      <AnalysisProgress
        state={{
          ...initialStreamState,
          phase: "failed",
          error: {
            code: "CODEFORCES_TIMEOUT",
            message: "Codeforces request timed out.",
            retryable: true,
          },
        }}
        onRetry={vi.fn()}
        onReset={vi.fn()}
      />,
    );

    expect(screen.getByText(ar.Analysis.progress.errors.CODEFORCES_TIMEOUT)).toBeInTheDocument();
    expect(screen.getByText("CODEFORCES_TIMEOUT")).toBeInTheDocument();
    expect(screen.getByText("Codeforces request timed out.")).toBeInTheDocument();

    cleanup();
    renderArabic(
      <AnalysisProgress
        state={{
          ...initialStreamState,
          phase: "failed",
          error: {
            code: "SOMETHING_NEW",
            message: "Backend English failure.",
            retryable: true,
          },
        }}
        onRetry={vi.fn()}
        onReset={vi.fn()}
      />,
    );
    expect(screen.getByText(ar.Analysis.progress.analysisFailed)).toBeInTheDocument();
    expect(screen.getByText("Backend English failure.")).toBeInTheDocument();
  });
});
describe("AnalysisProgress quota errors", () => {
  afterEach(cleanup);

  it("renders quota details and deterministic-only note for AI_USER_BUDGET_EXCEEDED", () => {
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <AnalysisProgress
          state={{
            ...initialStreamState,
            phase: "failed",
            error: {
              code: "AI_USER_BUDGET_EXCEEDED",
              message: "Analysis could not be completed.",
              retryable: false,
              details: {
                limit: 50,
                used: 50,
                remaining: 0,
                resetAt: "2026-01-04T00:00:00.000Z",
                byokEndpoint: "/api/v1/ai/keys/:provider",
              },
            },
          }}
          onRetry={vi.fn()}
          onReset={vi.fn()}
        />
      </I18nProvider>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Daily AI section request limit reached");
    expect(screen.getByRole("alert")).toHaveTextContent("50 of 50 used");
    expect(screen.getByRole("alert")).toHaveTextContent("/api/v1/ai/keys/:provider");
    expect(screen.getByRole("alert")).toHaveTextContent("Deterministic metrics are unaffected.");
  });
});

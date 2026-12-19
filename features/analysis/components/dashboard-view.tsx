"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { ByokPrompt } from "@/features/ai/components/byok-prompt";
import { RunAiPicker } from "@/features/ai/components/run-ai-picker";
import { useAiSettingsQuery } from "@/features/ai/hooks";
import type { AiSettings } from "@/lib/api/contracts";
import type { AnalysisAiSelection } from "../stream";
import { useAnalysisStream } from "../use-analysis-stream";
import { AnalysisHistory } from "./analysis-history";
import { AnalysisProgress } from "./analysis-progress";
import { HandleForm } from "./handle-form";
import { NextTrainingAction } from "./next-training-action";

export function DashboardView() {
  const { data: aiSettings } = useAiSettingsQuery();
  return <DashboardContent key={aiSettings ? "ready" : "loading"} aiSettings={aiSettings} />;
}

function DashboardContent({ aiSettings }: { aiSettings: AiSettings | undefined }) {
  const t = useTranslations("Analysis.dashboard");
  const { state, start, retry, reset, cancel, cancelling, cancelError, pollError } = useAnalysisStream();
  const [aiSelection, setAiSelection] = useState<AnalysisAiSelection | null>(
    aiSettings?.preference ?? null,
  );
  const isLocked = state.phase !== "idle";
  const aiSelectionInvalid = Boolean(aiSelection && !aiSelection.model);
  const showSpinner =
    state.phase === "connecting" || state.phase === "streaming" || state.phase === "disconnected";

  return (
    <main id="main-content" className="mx-auto grid w-full max-w-6xl gap-12 px-5 py-10 sm:px-8 sm:py-14">
      <header className="grid gap-3">
        <p className="eyebrow flex items-center gap-2.5">
          <span className="size-2.5 bg-[var(--accent)]" aria-hidden />
          {t("eyebrow")}
        </p>
        <h1 className="display-title max-w-4xl">
          {t("titleBefore")}<span className="text-[var(--accent)]">{t("titleAccent")}</span>{t("titleAfter")}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-[var(--text-2)] sm:text-base">
          {t("description")}
        </p>
      </header>

      <ByokPrompt />

      <NextTrainingAction />

      <section
        aria-labelledby="new-analysis-heading"
        className="panel-elevated grid gap-6 p-5 sm:p-7"
      >
        <div className="grid gap-2">
          <p className="eyebrow">{t("newAnalysis")}</p>
          <h2 id="new-analysis-heading" className="scroll-mt-24 text-xl font-extrabold uppercase tracking-[-0.02em] sm:text-2xl">
            {t("handleHeading")}
          </h2>
        </div>

        {aiSettings ? (
          <RunAiPicker
            settings={aiSettings}
            selection={aiSelection}
            onChange={setAiSelection}
            disabled={isLocked}
          />
        ) : null}

        <HandleForm
          disabled={isLocked || aiSelectionInvalid}
          pending={showSpinner}
          onStart={(handle) => start(handle, aiSelection)}
        />

        <AnalysisProgress
          state={state}
          pollError={pollError}
          onRetry={() => retry(aiSelection)}
          onReset={reset}
          onCancel={() => void cancel()}
          cancelling={cancelling}
          cancelError={cancelError}
        />
      </section>

      <AnalysisHistory />
    </main>
  );
}

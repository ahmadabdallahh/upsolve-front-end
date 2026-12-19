import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import type { AiSettings } from "@/lib/api/contracts";
import { RunAiPicker } from "./run-ai-picker";

const catalog = {
  capabilities: ["fast", "reasoning", "coding"] as const,
  tiers: ["free", "paid"] as const,
  providers: [
    {
      id: "gemini" as const,
      label: "Gemini",
      kind: "gemini" as const,
      baseUrl: null,
      models: [{ id: "gemini-2.5-flash", label: "Gemini Flash", tier: "free" as const, capabilities: [] }],
    },
  ],
};

function renderPicker(credentials: AiSettings["credentials"]) {
  const settings: AiSettings = {
    catalog: { ...catalog, capabilities: [...catalog.capabilities], tiers: [...catalog.tiers] },
    credentials,
    preference: null,
  };
  return render(
    <I18nProvider initialLocale="en">
      <RunAiPicker settings={settings} selection={null} onChange={vi.fn()} disabled={false} />
    </I18nProvider>,
  );
}

describe("RunAiPicker", () => {
  afterEach(() => cleanup());

  it("shows an inline hint and AI settings link when no keys are saved", () => {
    renderPicker([]);
    expect(
      screen.getByText("Using server default. Add your AI API key in Settings → AI to use your own models."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Manage keys" })).toHaveAttribute("href", "/settings?tab=ai");
  });

  it("hides the hint when a credential is saved", () => {
    renderPicker([
      {
        provider: "gemini",
        keyLast4: "1234",
        status: "valid",
        lastValidatedAt: null,
        baseUrl: null,
        customName: null,
        customModels: [],
      },
    ]);
    expect(screen.queryByText(/Using server default/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Manage keys" })).toHaveAttribute("href", "/settings?tab=ai");
  });
});

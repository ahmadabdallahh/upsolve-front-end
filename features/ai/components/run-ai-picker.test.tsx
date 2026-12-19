import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import type { AiSettings } from "@/lib/api/contracts";
import { RunAiPicker, type RunAiSelectionValue } from "./run-ai-picker";

const catalog = {
  capabilities: ["fast", "reasoning", "coding"] as const,
  tiers: ["free", "paid"] as const,
  providers: [
    {
      id: "gemini" as const,
      label: "Gemini",
      kind: "gemini" as const,
      baseUrl: null,
      models: [
        { id: "gemini-2.5-flash", label: "Gemini Flash", tier: "free" as const, capabilities: ["fast" as const] },
        { id: "gemini-2.5-pro", label: "Gemini Pro", tier: "paid" as const, capabilities: ["reasoning" as const] },
      ],
    },
    {
      id: "custom" as const,
      label: "Custom",
      kind: "openai-compatible" as const,
      baseUrl: "https://api.example.com/v1",
      models: [],
    },
  ],
};

function makeSettings(credentials: AiSettings["credentials"]): AiSettings {
  return {
    catalog: { ...catalog, capabilities: [...catalog.capabilities], tiers: [...catalog.tiers] },
    credentials,
    preference: null,
  };
}

function renderPicker(credentials: AiSettings["credentials"], selection: RunAiSelectionValue | null = null) {
  const settings = makeSettings(credentials);
  return render(
    <I18nProvider initialLocale="en">
      <RunAiPicker settings={settings} selection={selection} onChange={vi.fn()} disabled={false} />
    </I18nProvider>,
  );
}

function ControlledPicker({ initial }: { initial: RunAiSelectionValue | null }) {
  const [selection, setSelection] = useState<RunAiSelectionValue | null>(initial);
  return (
    <>
      <RunAiPicker
        settings={makeSettings([
          {
            provider: "gemini",
            keyLast4: "1234",
            status: "valid",
            lastValidatedAt: null,
            baseUrl: null,
            customName: null,
            customModels: [],
          },
          {
            provider: "custom",
            keyLast4: "5678",
            status: "valid",
            lastValidatedAt: null,
            baseUrl: "https://api.example.com/v1",
            customName: null,
            customModels: [],
          },
        ])}
        selection={selection}
        onChange={setSelection}
        disabled={false}
      />
      <output data-testid="selection">{selection ? `${selection.provider}:${selection.model}` : "server"}</output>
    </>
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

  it("updates the selected model when a category filter hides it", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en">
        <ControlledPicker initial={{ provider: "gemini", model: "gemini-2.5-flash" }} />
      </I18nProvider>,
    );

    await user.selectOptions(screen.getByRole("combobox", { name: "Filter models by category" }), "reasoning");

    expect(screen.getByTestId("selection")).toHaveTextContent("gemini:gemini-2.5-pro");
    expect(screen.getByRole("combobox", { name: "AI model for this run" })).toHaveValue("gemini-2.5-pro");
  });

  it("preserves a provider with zero models and shows the add-models hint", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en">
        <ControlledPicker initial={{ provider: "gemini", model: "gemini-2.5-flash" }} />
      </I18nProvider>,
    );

    await user.selectOptions(screen.getByRole("combobox", { name: "AI provider for this run" }), "custom");

    expect(screen.getByRole("combobox", { name: "AI provider for this run" })).toHaveValue("custom");
    expect(screen.getByTestId("selection")).toHaveTextContent("custom:");
    expect(screen.getByRole("combobox", { name: "AI model for this run" })).toBeDisabled();
    expect(screen.getByText("Add model IDs for this custom provider in Settings.")).toBeInTheDocument();
  });
});

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import type { AiSettings } from "@/lib/api/contracts";
import { RunAiPicker, type RunAiSelectionValue } from "./run-ai-picker";
import en from "@/messages/en.json";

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
        {
          id: "gemini-2.5-flash",
          label: "Gemini Flash",
          tier: "free" as const,
          capabilities: ["fast" as const],
        },
        {
          id: "gemini-2.5-pro",
          label: "Gemini Pro",
          tier: "paid" as const,
          capabilities: ["reasoning" as const],
        },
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

function makeSettings(
  credentials: AiSettings["credentials"],
  preference: AiSettings["preference"] = null,
): AiSettings {
  return {
    catalog: { ...catalog, capabilities: [...catalog.capabilities], tiers: [...catalog.tiers] },
    credentials,
    preference,
  };
}

function renderPicker(
  credentials: AiSettings["credentials"],
  selection: RunAiSelectionValue | null = null,
  preference: AiSettings["preference"] = null,
) {
  const settings = makeSettings(credentials, preference);
  return render(
    <I18nProvider initialLocale="en" initialMessages={en}>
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
      <output data-testid="selection">
        {selection ? `${selection.provider}:${selection.model}` : "server"}
      </output>
    </>
  );
}

describe("RunAiPicker", () => {
  afterEach(() => cleanup());

  it("shows an inline hint and AI settings link when no keys are saved", () => {
    renderPicker([]);
    expect(
      screen.getByText(
        "Using server default. Add your AI API key in Settings → AI to use your own models.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Manage keys" })).toHaveAttribute(
      "href",
      "/settings?tab=ai",
    );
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
    expect(screen.getByRole("link", { name: "Manage keys" })).toHaveAttribute(
      "href",
      "/settings?tab=ai",
    );
  });

  it("updates the selected model when a category filter hides it", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <ControlledPicker initial={{ provider: "gemini", model: "gemini-2.5-flash" }} />
      </I18nProvider>,
    );

    await user.selectOptions(screen.getByRole("combobox", { name: "Category" }), "reasoning");

    expect(screen.getByTestId("selection")).toHaveTextContent("gemini:gemini-2.5-pro");
    expect(screen.getByRole("combobox", { name: "Model" })).toHaveValue("gemini-2.5-pro");
  });

  it("preserves a provider with zero models and shows the add-models hint", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <ControlledPicker initial={{ provider: "gemini", model: "gemini-2.5-flash" }} />
      </I18nProvider>,
    );

    await user.selectOptions(screen.getByRole("combobox", { name: "Provider" }), "custom");

    expect(screen.getByRole("combobox", { name: "Provider" })).toHaveValue("custom");
    expect(screen.getByTestId("selection")).toHaveTextContent("custom:");
    expect(screen.getByRole("combobox", { name: "Model" })).toBeDisabled();
    expect(
      screen.getByText("Add model IDs for this custom provider in Settings."),
    ).toBeInTheDocument();
  });

  it("shows the saved preference provider and model when there is no explicit selection", () => {
    renderPicker(
      [
        {
          provider: "gemini",
          keyLast4: "1234",
          status: "valid",
          lastValidatedAt: null,
          baseUrl: null,
          customName: null,
          customModels: [],
        },
      ],
      null,
      { provider: "gemini", model: "gemini-2.5-pro" },
    );

    expect(screen.getByRole("combobox", { name: "Provider" })).toHaveValue("gemini");
    expect(screen.getByRole("combobox", { name: "Model" })).toHaveValue("gemini-2.5-pro");
    expect(screen.getByRole("combobox", { name: "Category" })).toBeEnabled();
  });

  it("syncs the selected provider when selection arrives after mount", () => {
    const credentials: AiSettings["credentials"] = [
      {
        provider: "gemini",
        keyLast4: "1234",
        status: "valid",
        lastValidatedAt: null,
        baseUrl: null,
        customName: null,
        customModels: [],
      },
    ];
    const settings = makeSettings(credentials);
    const { rerender } = render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <RunAiPicker settings={settings} selection={null} onChange={vi.fn()} disabled={false} />
      </I18nProvider>,
    );
    expect(screen.getByRole("combobox", { name: "Provider" })).toHaveValue("");

    rerender(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <RunAiPicker
          settings={settings}
          selection={{ provider: "gemini", model: "gemini-2.5-pro" }}
          onChange={vi.fn()}
          disabled={false}
        />
      </I18nProvider>,
    );
    expect(screen.getByRole("combobox", { name: "Provider" })).toHaveValue("gemini");
    expect(screen.getByRole("combobox", { name: "Model" })).toHaveValue("gemini-2.5-pro");
  });

  it("preserves the saved preference model when changing category without an explicit selection", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <RunAiPicker
          settings={makeSettings(
            [
              {
                provider: "gemini",
                keyLast4: "1234",
                status: "valid",
                lastValidatedAt: null,
                baseUrl: null,
                customName: null,
                customModels: [],
              },
            ],
            { provider: "gemini", model: "gemini-2.5-pro" },
          )}
          selection={null}
          onChange={onChange}
          disabled={false}
        />
      </I18nProvider>,
    );

    await user.selectOptions(screen.getByRole("combobox", { name: "Category" }), "reasoning");

    expect(onChange).toHaveBeenLastCalledWith({ provider: "gemini", model: "gemini-2.5-pro" });
  });

  it("syncs provider back to the saved preference when an external selection clears", () => {
    const credentials: AiSettings["credentials"] = [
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
    ];
    const settings = makeSettings(credentials, { provider: "gemini", model: "gemini-2.5-pro" });
    const { rerender } = render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <RunAiPicker
          settings={settings}
          selection={{ provider: "custom", model: "" }}
          onChange={vi.fn()}
          disabled={false}
        />
      </I18nProvider>,
    );
    expect(screen.getByRole("combobox", { name: "Provider" })).toHaveValue("custom");

    rerender(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <RunAiPicker settings={settings} selection={null} onChange={vi.fn()} disabled={false} />
      </I18nProvider>,
    );
    expect(screen.getByRole("combobox", { name: "Provider" })).toHaveValue("gemini");
    expect(screen.getByRole("combobox", { name: "Model" })).toHaveValue("gemini-2.5-pro");
  });

  it("lets a saved-preference picker switch back to server default", async () => {
    const user = userEvent.setup();
    const credentials: AiSettings["credentials"] = [
      {
        provider: "gemini",
        keyLast4: "1234",
        status: "valid",
        lastValidatedAt: null,
        baseUrl: null,
        customName: null,
        customModels: [],
      },
    ];
    function PreferencePicker() {
      const [selection, setSelection] = useState<RunAiSelectionValue | null>(null);
      return (
        <>
          <RunAiPicker
            settings={makeSettings(credentials, { provider: "gemini", model: "gemini-2.5-pro" })}
            selection={selection}
            onChange={setSelection}
            disabled={false}
          />
          <output data-testid="selection">
            {selection ? `${selection.provider}:${selection.model}` : "server"}
          </output>
        </>
      );
    }
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <PreferencePicker />
      </I18nProvider>,
    );
    expect(screen.getByRole("combobox", { name: "Provider" })).toHaveValue("gemini");

    await user.selectOptions(screen.getByRole("combobox", { name: "Provider" }), "");

    expect(screen.getByRole("combobox", { name: "Provider" })).toHaveValue("");
    expect(screen.getByTestId("selection")).toHaveTextContent("server");
  });

  it("falls back to server default when a saved preference points to a dead key or model", () => {
    const credentials: AiSettings["credentials"] = [
      {
        provider: "gemini",
        keyLast4: "1234",
        status: "valid",
        lastValidatedAt: null,
        baseUrl: null,
        customName: null,
        customModels: [],
      },
    ];
    renderPicker(credentials, null, { provider: "gemini", model: "removed-model" });
    expect(screen.getByRole("combobox", { name: "Provider" })).toHaveValue("");
    expect(screen.getByRole("combobox", { name: "Model" })).toHaveValue("");

    cleanup();
    renderPicker([], null, { provider: "custom", model: "my-model" });
    expect(screen.getByRole("combobox", { name: "Provider" })).toHaveValue("");
  });
});

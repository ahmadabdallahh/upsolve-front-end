import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import type { AiSettings } from "@/lib/api/contracts";
import { DashboardView } from "./dashboard-view";
import en from "@/messages/en.json";

const state = vi.hoisted(() => ({
  ai: {
    data: undefined as AiSettings | undefined,
    isPending: true,
    isError: false,
    refetch: vi.fn(),
  },
  aiCalls: 0,
  pickerSelection: null as unknown,
  user: { id: "22222222-2222-4222-8222-222222222222", codeforcesHandle: "" },
  streamPhase: "idle",
  push: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("@/features/ai/hooks", () => ({
  useAiSettingsQuery: () => {
    state.aiCalls += 1;
    return state.ai;
  },
}));
vi.mock("@/features/auth/hooks", () => ({
  useSessionQuery: () => ({ data: state.user }),
}));
vi.mock("../use-analysis-stream", () => ({
  useAnalysisStream: () => ({
    state: { phase: state.streamPhase },
    start: vi.fn(),
    retry: vi.fn(),
    reset: vi.fn(),
    cancel: vi.fn(),
    cancelling: false,
    cancelError: false,
    pollError: null,
  }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: state.push }),
}));
vi.mock("sonner", () => ({ toast: (...args: unknown[]) => state.toast(...args) }));
vi.mock("@/lib/analytics", () => ({ trackReturnVisit: vi.fn() }));
vi.mock("@/features/ai/components/run-ai-picker", () => ({
  RunAiPicker: ({ selection }: { selection: unknown }) => {
    state.pickerSelection = selection;
    return <div data-testid="run-ai-picker" />;
  },
}));
vi.mock("./onboarding-card", () => ({ OnboardingCard: () => null }));
vi.mock("./next-training-action", () => ({ NextTrainingAction: () => null }));
vi.mock("./analysis-history", () => ({ AnalysisHistory: () => null }));
vi.mock("./analysis-progress", () => ({ AnalysisProgress: () => null }));

function renderDashboard() {
  return render(
    <I18nProvider initialLocale="en" initialMessages={en}>
      <DashboardView />
    </I18nProvider>,
  );
}

const readySettings = {
  credentials: [],
  preference: null,
  catalog: {
    providers: [
      {
        id: "gemini",
        label: "Gemini",
        kind: "gemini",
        baseUrl: null,
        models: [
          {
            id: "gemini-2.5-pro",
            label: "Gemini Pro",
            tier: "paid",
            capabilities: ["reasoning"],
          },
        ],
      },
    ],
    capabilities: ["fast", "reasoning", "coding"],
    tiers: ["free", "paid"],
  },
} as unknown as AiSettings;

describe("DashboardView AI settings states", () => {
  beforeEach(() => {
    state.ai = {
      data: undefined,
      isPending: true,
      isError: false,
      refetch: vi.fn(),
    };
    state.aiCalls = 0;
    state.pickerSelection = null;
    state.user = { id: "22222222-2222-4222-8222-222222222222", codeforcesHandle: "" };
    state.streamPhase = "idle";
    state.push = vi.fn();
    state.toast = vi.fn();
    window.sessionStorage.clear();
  });
  afterEach(cleanup);

  it("shows AI settings failure visibly while Advanced options are collapsed and retries", async () => {
    const user = userEvent.setup();
    const refetch = vi.fn();
    state.ai = { data: undefined, isPending: false, isError: true, refetch };
    renderDashboard();

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Could not load AI settings. Using server default.");
    const details = document.querySelector("details");
    expect(details).not.toHaveAttribute("open");
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it("shows loading visibly outside collapsed details and keeps typed handle and focus", async () => {
    const user = userEvent.setup();
    const { rerender } = renderDashboard();

    expect(document.querySelector("details")).not.toHaveAttribute("open");
    expect(screen.getByRole("status", { name: "Loading AI settings" })).toBeInTheDocument();

    const input = screen.getByRole("textbox", { name: "Codeforces handle" });
    await user.type(input, "tourist");
    expect(input).toHaveFocus();

    state.ai = { data: readySettings, isPending: false, isError: false, refetch: vi.fn() };
    rerender(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <DashboardView />
      </I18nProvider>,
    );

    const inputAfter = screen.getByRole("textbox", { name: "Codeforces handle" });
    expect(inputAfter).toHaveValue("tourist");
    expect(inputAfter).toHaveFocus();
  });

  it("passes AI settings to ByokPrompt without a duplicate settings query", async () => {
    state.streamPhase = "streaming";
    state.ai = { data: readySettings, isPending: false, isError: false, refetch: vi.fn() };
    renderDashboard();

    await waitFor(() => expect(state.toast).toHaveBeenCalled());
    expect(state.aiCalls).toBe(1);
  });

  it("applies the saved AI preference when the user has no explicit selection", async () => {
    const preference = { provider: "gemini" as const, model: "gemini-2.5-pro" };
    state.ai = {
      data: {
        ...readySettings,
        preference,
        credentials: [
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
      },
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    };
    renderDashboard();

    await waitFor(() => expect(state.pickerSelection).toEqual(preference));
    expect(screen.getByText(/gemini \/ gemini-2\.5-pro/)).toBeInTheDocument();
  });

  it("updates the advanced summary when a date range is chosen", async () => {
    state.ai = { data: readySettings, isPending: false, isError: false, refetch: vi.fn() };
    const user = userEvent.setup();
    renderDashboard();

    const details = document.querySelector("details") as HTMLElement;
    const summary = details.querySelector("summary") as HTMLElement;
    expect(summary).toHaveTextContent("Full history");
    await user.click(summary);
    await user.click(screen.getByRole("radio", { name: "Date range" }));
    expect(summary).toHaveTextContent("Date range");
    expect(summary).not.toHaveTextContent("Full history");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

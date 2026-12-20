import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import type { AiSettings } from "@/lib/api/contracts";
import { ByokPrompt } from "./byok-prompt";
import en from "@/messages/en.json";

const state = vi.hoisted(() => ({
  user: { id: "22222222-2222-4222-8222-222222222222" } as { id: string } | undefined,
  aiSettings: undefined as AiSettings | undefined,
  push: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("@/features/auth/hooks", () => ({
  useSessionQuery: () => ({ data: state.user }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: state.push }),
}));
vi.mock("sonner", () => ({ toast: (...args: unknown[]) => state.toast(...args) }));

function settingsWithKeys(count: number) {
  return {
    credentials: Array.from({ length: count }, () => ({
      provider: "gemini",
      keyLast4: "1234",
      status: "valid",
      lastValidatedAt: null,
      baseUrl: null,
      customName: null,
      customModels: [],
    })),
  } as unknown as AiSettings;
}

function renderPrompt(aiSettings: AiSettings | undefined = state.aiSettings) {
  return render(
    <I18nProvider initialLocale="en" initialMessages={en}>
      <ByokPrompt aiSettings={aiSettings} />
    </I18nProvider>,
  );
}

describe("ByokPrompt", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    state.user = { id: "22222222-2222-4222-8222-222222222222" };
    state.aiSettings = settingsWithKeys(0);
    state.push = vi.fn();
    state.toast = vi.fn();
  });

  afterEach(() => cleanup());

  it("shows a toast once with an Add AI key action and stores the flag", async () => {
    renderPrompt();

    await waitFor(() => expect(state.toast).toHaveBeenCalledTimes(1));
    const [message, options] = state.toast.mock.calls[0];
    expect(message).toContain("Add your AI API key");
    expect(options.action.label).toBe("Add AI key");
    expect(window.sessionStorage.getItem(`upsolve:byok-toast:${state.user!.id}`)).toBe("1");

    options.action.onClick();
    expect(state.push).toHaveBeenCalledWith("/settings?tab=ai");

    cleanup();
    renderPrompt();
    expect(state.toast).toHaveBeenCalledTimes(1);
  });

  it("does not show when credentials exist", async () => {
    state.aiSettings = settingsWithKeys(1);
    renderPrompt();
    await waitFor(() => expect(state.toast).not.toHaveBeenCalled());
    expect(window.sessionStorage.getItem(`upsolve:byok-toast:${state.user!.id}`)).toBeNull();
  });

  it("does not show when the session flag is already set", async () => {
    window.sessionStorage.setItem(`upsolve:byok-toast:${state.user!.id}`, "1");
    renderPrompt();
    await waitFor(() => expect(state.toast).not.toHaveBeenCalled());
  });

  it("does not show while settings are unavailable or the user is missing", async () => {
    state.aiSettings = undefined;
    const { rerender } = renderPrompt();
    await waitFor(() => expect(state.toast).not.toHaveBeenCalled());

    state.aiSettings = settingsWithKeys(0);
    state.user = undefined;
    rerender(
      <I18nProvider initialLocale="en" initialMessages={en}>
        <ByokPrompt aiSettings={state.aiSettings} />
      </I18nProvider>,
    );
    await waitFor(() => expect(state.toast).not.toHaveBeenCalled());
  });
});

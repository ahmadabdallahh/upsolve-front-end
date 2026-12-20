import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import { PREFERENCES_STORAGE_KEY } from "@/lib/preferences";
import en from "@/messages/en.json";
import { AiQuotaNotice } from "./quota-notice";
import { ProviderKeyForm } from "./provider-key-form";

const hooks = vi.hoisted(() => ({
  query: {
    isPending: false,
    isError: false,
    data: {
      day: "2026-01-03",
      limit: 50,
      used: 12,
      remaining: 38,
      resetAt: "2026-01-04T00:00:00.000Z",
      appliesTo: "server_gemini",
      byokBypassesQuota: true,
      byokEndpoint: "/api/v1/ai/keys/:provider",
    } as
      | {
          day: string;
          limit: number;
          used: number;
          remaining: number;
          resetAt: string;
          appliesTo: string;
          byokBypassesQuota: boolean;
          byokEndpoint: string;
        }
      | undefined,
  },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("../hooks", () => ({
  useAiUsageQuery: () => hooks.query,
  useSaveAiKeyMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

function renderWithQuery(ui: React.ReactNode) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <I18nProvider initialLocale="en" initialMessages={en}>
        {ui}
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe("AI quota UI", () => {
  afterEach(() => {
    cleanup();
    window.localStorage.removeItem(PREFERENCES_STORAGE_KEY);
  });

  it("shows remaining quota, reset time, BYOK bypass path, and pricing link before hitting the limit", () => {
    renderWithQuery(<AiQuotaNotice />);
    expect(screen.getByText(/Server AI section requests: 38 of 50 left today/)).toBeInTheDocument();
    expect(screen.getByText(/about 10 analyses per day/)).toBeInTheDocument();
    expect(screen.getByText(/Up to 10 new analyses can be started per hour/)).toBeInTheDocument();
    expect(screen.getByText(/Quota resets/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add a key in Settings → AI" })).toHaveAttribute(
      "href",
      "/settings?tab=ai",
    );
    expect(screen.getByRole("link", { name: "Free-tier and BYOK details" })).toHaveAttribute(
      "href",
      "/help#pricing",
    );
  });

  it("formats the reset clock in UTC even when the account timezone differs", () => {
    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({ timezone: "America/New_York" }),
    );
    renderWithQuery(<AiQuotaNotice />);
    expect(screen.getByText(/Quota resets Jan 4, 2026, 12:00 AM \(UTC\)/)).toBeInTheDocument();
  });

  it("shows loading and unavailable states", () => {
    hooks.query = { ...hooks.query, isPending: true, data: undefined };
    renderWithQuery(<AiQuotaNotice />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading daily AI section request quota");
    cleanup();
    hooks.query = { ...hooks.query, isPending: false, isError: true, data: undefined };
    renderWithQuery(<AiQuotaNotice />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Daily AI section request quota is unavailable right now",
    );
  });

  it("links BYOK key form to privacy/help key handling and legal pages", () => {
    hooks.query = {
      isPending: false,
      isError: false,
      data: {
        day: "2026-01-03",
        limit: 50,
        used: 12,
        remaining: 38,
        resetAt: "2026-01-04T00:00:00.000Z",
        appliesTo: "server_gemini",
        byokBypassesQuota: true,
        byokEndpoint: "/api/v1/ai/keys/:provider",
      },
    };
    renderWithQuery(
      <ProviderKeyForm
        provider={{
          id: "gemini",
          label: "Gemini",
          kind: "gemini",
          baseUrl: null,
          models: [],
        }}
      />,
    );
    expect(screen.getByRole("link", { name: "How your key is handled" })).toHaveAttribute(
      "href",
      "/privacy#ai-key",
    );
    expect(screen.getByRole("link", { name: "AI key help" })).toHaveAttribute(
      "href",
      "/help#ai-key",
    );
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
    expect(screen.getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/terms");
    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute("href", "/about");
    expect(screen.getByRole("link", { name: "Support" })).toHaveAttribute("href", "/support");
  });
});

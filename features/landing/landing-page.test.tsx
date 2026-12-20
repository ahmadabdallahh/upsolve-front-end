import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import en from "@/messages/en.json";
import { LandingPage } from "./landing-page";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  track: vi.fn(),
  useLandingMotion: vi.fn(),
  session: { data: undefined as unknown, isPending: false },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace, refresh: mocks.refresh }),
  usePathname: () => "/",
}));
vi.mock("@/lib/analytics", () => ({ track: mocks.track }));
vi.mock("@/features/auth/hooks", () => ({
  useSessionQuery: () => mocks.session,
  sessionState: (session: {
    data?: unknown;
    isPending?: boolean;
    isError?: boolean;
    error?: unknown;
  }) => {
    if (session.data) return "signedIn";
    if (session.isPending) return "pending";
    if (session.isError)
      return session.error && (session.error as { status?: number }).status === 401
        ? "guest"
        : "pending";
    return "guest";
  },
}));
vi.mock("@/features/auth/components/auth-dialog", () => ({
  AuthDialog: ({ initialMode, onClose }: { initialMode: string; onClose: () => void }) => (
    <div role="dialog" aria-label="mock auth dialog" data-mode={initialMode}>
      <button type="button" onClick={onClose}>
        close auth
      </button>
    </div>
  ),
}));
vi.mock("@/features/landing/use-landing-motion", () => ({
  useLandingMotion: mocks.useLandingMotion,
}));

function renderLanding() {
  return render(
    <I18nProvider initialLocale="en" initialMessages={en}>
      <LandingPage />
    </I18nProvider>,
  );
}

describe("LandingPage", () => {
  beforeEach(() => {
    mocks.useLandingMotion.mockClear();
    mocks.session = { data: undefined, isPending: false };
  });
  afterEach(cleanup);

  it("shows login and signup to logged-out visitors even with a pending session", () => {
    renderLanding();
    const header = document.querySelector("header") as HTMLElement;
    expect(within(header).getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
    expect(within(header).getByRole("link", { name: "Sign up" })).toHaveAttribute(
      "href",
      "/signup",
    );
    expect(within(header).queryByRole("link", { name: "Open dashboard" })).not.toBeInTheDocument();

    cleanup();
    mocks.session = { data: undefined, isPending: true };
    renderLanding();
    const pendingHeader = document.querySelector("header") as HTMLElement;
    expect(
      within(pendingHeader).queryByRole("link", { name: "Open dashboard" }),
    ).not.toBeInTheDocument();
    expect(within(pendingHeader).queryByRole("link", { name: "Sign up" })).not.toBeInTheDocument();
  });

  it("shows the dashboard link to logged-in users", () => {
    mocks.session = {
      data: { id: "user-1", username: "coder" },
      isPending: false,
    };
    renderLanding();
    const header = document.querySelector("header") as HTMLElement;
    expect(within(header).getByRole("link", { name: "Open dashboard" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    expect(within(header).queryByRole("link", { name: "Sign up" })).not.toBeInTheDocument();
    const main = screen.getByRole("main");
    expect(main).not.toHaveTextContent(/Create a free account/i);
    for (const link of within(main).getAllByRole("link", { name: "Open dashboard" })) {
      expect(link).toHaveAttribute("href", "/dashboard");
    }
    const footer = document.querySelector("footer") as HTMLElement;
    expect(within(footer).getByRole("link", { name: "Open dashboard" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    expect(within(footer).queryByRole("link", { name: "Log in" })).not.toBeInTheDocument();
  });

  it("renders the hero and links to the sample report", () => {
    renderLanding();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Train Smarter.");
    expect(screen.getByText(/Free today — built for ICPC/)).toBeInTheDocument();
    expect(document.querySelector('header a[href="/icpc"]')).toBeInTheDocument();
    expect(document.querySelector('header a[href="#v7-pricing"]')).toBeInTheDocument();
    expect(
      screen.getByLabelText("Codeforces handle (sample illustration only)"),
    ).toBeInTheDocument();
    const main = screen.getByRole("main");
    expect(within(main).getByRole("link", { name: "Sample report" })).toHaveAttribute(
      "href",
      "/demo",
    );
    expect(mocks.useLandingMotion).toHaveBeenCalledOnce();
  });

  it("routes the entered handle to the demo report", async () => {
    const user = userEvent.setup();
    renderLanding();
    const input = screen.getByLabelText("Codeforces handle (sample illustration only)");
    await user.type(input, "  tourist  ");
    await user.click(screen.getByRole("button", { name: "View fictional sample report" }));
    expect(mocks.push).toHaveBeenCalledWith("/demo?handle=tourist");
  });

  it("routes to plain demo when handle is empty", async () => {
    const user = userEvent.setup();
    renderLanding();
    await user.click(screen.getByRole("button", { name: "View fictional sample report" }));
    expect(mocks.push).toHaveBeenCalledWith("/demo");
  });

  it("shows an accessible inline error and stays on page for an invalid handle", async () => {
    const user = userEvent.setup();
    renderLanding();
    const input = screen.getByLabelText("Codeforces handle (sample illustration only)");
    await user.type(input, "bad handle!");
    await user.click(screen.getByRole("button", { name: "View fictional sample report" }));

    expect(mocks.push).not.toHaveBeenCalled();
    expect(input).toHaveAttribute("aria-invalid", "true");
    const error = screen.getByRole("alert");
    expect(error).toHaveAttribute("id", "landing-handle-error");
    expect(error).toHaveTextContent(en.Validation.handleChars);
    expect(input).toHaveAttribute("aria-describedby", "landing-handle-error");

    await user.clear(input);
    await user.type(input, "tourist");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "View fictional sample report" }));
    expect(mocks.push).toHaveBeenCalledWith("/demo?handle=tourist");
  });

  it("renders ICPC framing and honest free-tier pricing details", () => {
    const merged = {
      ...en,
      Landing: {
        ...en.Landing,
        footer: { ...en.Landing.footer, pricing: "Pricing & limits" },
        community: {
          kicker: "ICPC & competitive programming communities",
          title: "Built for ICPC teams, coaches, and regionals",
          body: "For ICPC teams across MENA, in Arabic or English.",
          teamsTitle: "Teams & coaches",
          teamsBody: "Coaches review assigned students read-only.",
          regionalsTitle: "Regionals & MENA",
          regionalsBody: "Made for ICPC regional preparation.",
          arabicTitle: "Arabic-first & RTL",
          arabicBody: "Every screen works right-to-left.",
        },
        pricing: {
          kicker: "Free tier & pricing honesty",
          title: "Free today. No paid tier yet.",
          body: "Core training is free.",
          freeTitle: "50 AI section requests / day (~10 analyses)",
          freeBody: "50 server-key Gemini AI section requests per day per account.",
          sharedTitle: "Shared 1,000 AI section requests / day ceiling",
          sharedBody: "Server-key AI section requests share 1,000 section requests per day.",
          byokTitle: "Bring your own key (BYOK)",
          byokBody: "Add your own AI provider key to bypass server quotas.",
          note: "There is no paid Upsolve subscription yet.",
          link: "Read full limits & methodology",
        },
      },
    };
    render(
      <I18nProvider initialLocale="en" initialMessages={merged}>
        <LandingPage />
      </I18nProvider>,
    );

    expect(
      screen.getByRole("heading", { name: "Built for ICPC teams, coaches, and regionals" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Teams & coaches")).toBeInTheDocument();
    expect(screen.getByText("Regionals & MENA")).toBeInTheDocument();
    expect(screen.getAllByText(/MENA/).length).toBeGreaterThan(0);
    expect(
      screen.getByRole("heading", { name: "Free today. No paid tier yet." }),
    ).toBeInTheDocument();
    expect(screen.getByText("50 AI section requests / day (~10 analyses)")).toBeInTheDocument();
    expect(screen.getByText("Shared 1,000 AI section requests / day ceiling")).toBeInTheDocument();
    expect(screen.getByText("Bring your own key (BYOK)")).toBeInTheDocument();
    expect(screen.getByText("There is no paid Upsolve subscription yet.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Read full limits & methodology" })).toHaveAttribute(
      "href",
      "/help#pricing",
    );
    const footer = document.querySelector("footer") as HTMLElement;
    expect(within(footer).getByRole("link", { name: "Pricing & limits" })).toHaveAttribute(
      "href",
      "#v7-pricing",
    );
  });

  it("opens the auth dialog from a CTA link", async () => {
    const user = userEvent.setup();
    renderLanding();
    expect(screen.queryByRole("dialog", { name: "mock auth dialog" })).not.toBeInTheDocument();
    const main = screen.getByRole("main");
    await user.click(within(main).getByRole("link", { name: "Get Started" }));
    expect(screen.getByRole("dialog", { name: "mock auth dialog" })).toHaveAttribute(
      "data-mode",
      "signup",
    );
  });

  it("opens the auth dialog in login mode from footer link", async () => {
    const user = userEvent.setup();
    renderLanding();
    const footer = document.querySelector("footer") as HTMLElement;
    await user.click(within(footer).getByRole("link", { name: "Log in" }));
    expect(screen.getByRole("dialog", { name: "mock auth dialog" })).toHaveAttribute(
      "data-mode",
      "login",
    );
  });

  it("renders footer legal, about and help links", () => {
    renderLanding();
    const footer = document.querySelector("footer") as HTMLElement;
    expect(within(footer).getByRole("link", { name: "About" })).toHaveAttribute("href", "/about");
    expect(footer.querySelector('a[href="/icpc"]')).toHaveTextContent(/ICPC|icpc/);
    expect(within(footer).getByRole("link", { name: "Help & Methodology" })).toHaveAttribute(
      "href",
      "/help",
    );
    expect(within(footer).getByRole("link", { name: "Privacy" })).toHaveAttribute(
      "href",
      "/privacy",
    );
    expect(within(footer).getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/terms");
    expect(within(footer).getByRole("link", { name: "Support" })).toHaveAttribute(
      "href",
      "/support",
    );
  });

  it("toggles the marquee pause state", async () => {
    const user = userEvent.setup();
    renderLanding();
    const pause = screen.getByRole("button", { name: "Pause topic ticker" });
    expect(pause).toHaveAttribute("aria-pressed", "false");
    await user.click(pause);
    const play = screen.getByRole("button", { name: "Play topic ticker" });
    expect(play).toHaveAttribute("aria-pressed", "true");
  });

  it("shows product capability stats instead of traction numbers", () => {
    renderLanding();
    const expected = [
      ["AI coaching sections per report", "5"],
      [en.Landing.stats.weeklyPlan, "5–7"],
      ["Deterministic metrics with provenance", "12"],
      ["Arabic and English with RTL", "EN / AR"],
    ] as const;
    for (const [label, value] of expected) {
      const stat = screen.getByText(label).closest(".stat") as HTMLElement;
      expect(within(stat).getByText(value)).toBeInTheDocument();
    }
    expect(screen.getByText("Product capabilities, not user counts.")).toBeInTheDocument();
  });

  it("mentions weekly plan, missed opportunities and Arabic support in features", () => {
    renderLanding();
    expect(
      screen.getByRole("heading", { name: "Contest missed opportunities" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Weekly training plan with auto-sync" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Arabic/).length).toBeGreaterThan(0);
  });
});

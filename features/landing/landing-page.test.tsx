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
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace, refresh: mocks.refresh }),
  usePathname: () => "/",
}));
vi.mock("@/lib/analytics", () => ({ track: mocks.track }));
vi.mock("@/features/auth/hooks", () => ({
  useSessionQuery: () => ({ data: undefined, isPending: false }),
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
  });
  afterEach(cleanup);

  it("renders the hero and links to the sample report", () => {
    renderLanding();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Train Smarter.");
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
      ["Problem weekly training plan", "7"],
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

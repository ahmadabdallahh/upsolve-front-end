import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nProvider } from "@/components/i18n-provider";
import en from "@/messages/en.json";
import React, { Suspense, type ReactNode } from "react";

import Home from "./page";
import LoginPage from "./login/page";
import SignupPage from "./signup/page";
import VerifyEmailPage from "./verify-email/page";
import ForgotPasswordPage from "./forgot-password/page";
import ResetPasswordPage from "./reset-password/page";
import AuthCallbackPage from "./auth/callback/page";
import DashboardPage from "./dashboard/page";
import ComparePage from "./compare/page";
import ContestsPage from "./contests/page";
import ContestDetailPage from "./contests/[contestId]/page";
import SettingsPage from "./settings/page";
import ReportPage from "./reports/[analysisId]/page";
import SharedReportPage from "./shared/[token]/page";
import AdminPage from "./admin/page";
import AdminReportPage from "./admin/analyses/[analysisId]/page";
import CoachPage from "./coach/page";
import CoachStudentPage from "./coach/students/[studentId]/page";
import CoachReportPage from "./coach/students/[studentId]/analyses/[analysisId]/page";
import TrainingPage from "./training/page";
import AboutPage from "./about/page";
import HelpPage from "./help/page";
import PrivacyPage from "./privacy/page";
import TermsPage from "./terms/page";
import SupportPage from "./support/page";
import DemoPage from "./demo/page";
import IcpcPage from "./icpc/page";
import UnsubscribePage from "./unsubscribe/page";
import NotFound from "./not-found";

vi.mock("@/features/auth/hooks", () => ({
  useSessionQuery: () => ({ data: { id: "user-1", role: "user" }, isPending: false }),
  sessionState: () => "signedIn",
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    has: () => false,
    get: (name: string) => (name === "language" ? { value: "en" } : undefined),
  })),
  headers: vi.fn(async () => new Headers({ "accept-language": "en" })),
}));

vi.mock("next-intl/server", () => ({
  getTranslations: vi.fn(async () => (key: string) => key),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/",
}));

vi.mock("@/features/landing/landing-page", () => ({
  LandingPage: () => <div data-testid="landing" />,
}));

vi.mock("@/features/icpc/components/icpc-contests-list", () => ({
  IcpcContestsList: () => <div data-testid="icpc-contests-list" />,
}));

vi.mock("@/features/auth/components/app-header", () => ({
  AppHeader: () => <div data-testid="app-header" />,
}));

vi.mock("@/features/auth/components/require-auth", () => ({
  RequireAuth: ({ children }: { children: ReactNode }) => (
    <div data-testid="require-auth">{children}</div>
  ),
}));

vi.mock("@/features/rbac/components/role-gate", () => ({
  RoleGate: ({ role, children }: { role: string; children: ReactNode }) => (
    <div data-testid="role-gate" data-role={role}>
      {children}
    </div>
  ),
}));

vi.mock("@/components/static-page-shell", () => ({
  StaticPageShell: ({
    eyebrow,
    title,
    children,
  }: {
    eyebrow: string;
    title: string;
    children: ReactNode;
  }) => (
    <div data-testid="static-page-shell">
      <span data-testid="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      {children}
    </div>
  ),
}));

vi.mock("@/features/auth/components/auth-page-shell", () => ({
  AuthPageShell: ({
    eyebrow,
    title,
    description,
    children,
  }: {
    eyebrow: string;
    title: string;
    description: string;
    children: ReactNode;
  }) => (
    <div data-testid="auth-page-shell">
      <span data-testid="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      <p>{description}</p>
      {children}
    </div>
  ),
}));

vi.mock("@/features/auth/components/login-form", () => ({
  LoginForm: ({
    initialIdentifier,
    initialNext,
    initialReason,
    initialVerified,
  }: Record<string, unknown>) => (
    <div
      data-testid="login-form"
      data-email={String(initialIdentifier)}
      data-next={String(initialNext)}
      data-reason={String(initialReason)}
      data-verified={String(initialVerified)}
    />
  ),
}));

vi.mock("@/features/auth/components/signup-form", () => ({
  SignupForm: () => <div data-testid="signup-form" />,
}));
vi.mock("@/features/auth/components/forgot-password-form", () => ({
  ForgotPasswordForm: () => <div data-testid="forgot-password-form" />,
}));
vi.mock("@/features/auth/components/reset-password-form", () => ({
  ResetPasswordForm: ({ initialEmail, initialToken }: Record<string, unknown>) => (
    <div
      data-testid="reset-password-form"
      data-email={String(initialEmail)}
      data-token={String(initialToken)}
    />
  ),
}));
vi.mock("@/features/auth/components/verify-email-form", () => ({
  VerifyEmailForm: ({ initialEmail, initialNext }: Record<string, unknown>) => (
    <div
      data-testid="verify-email-form"
      data-email={String(initialEmail)}
      data-next={String(initialNext)}
    />
  ),
}));
vi.mock("@/features/auth/components/oauth-callback", () => ({
  OAuthCallback: (props: Record<string, unknown>) => (
    <div data-testid="oauth-callback">{JSON.stringify(props)}</div>
  ),
}));

vi.mock("@/features/analysis/components/dashboard-view", () => ({
  DashboardView: () => <div data-testid="dashboard-view" />,
}));
vi.mock("@/features/compare/components/compare-view", () => ({
  CompareView: ({ initialBaseId, initialTargetId }: Record<string, unknown>) => (
    <div
      data-testid="compare-view"
      data-base={String(initialBaseId)}
      data-target={String(initialTargetId)}
    />
  ),
}));
vi.mock("@/features/contests/components/contests-view", () => ({
  ContestsView: ({ handleParam }: Record<string, unknown>) => (
    <div data-testid="contests-view" data-handle={String(handleParam)} />
  ),
}));
vi.mock("@/features/contests/components/contest-detail-view", () => ({
  ContestDetailView: ({ contestId, handleParam }: Record<string, unknown>) => (
    <div
      data-testid="contest-detail-view"
      data-contest={String(contestId)}
      data-handle={String(handleParam)}
    />
  ),
}));
vi.mock("@/features/report/components/report-view", () => ({
  ReportView: ({ analysisId }: Record<string, unknown>) => (
    <div data-testid="report-view" data-id={String(analysisId)} />
  ),
}));
vi.mock("@/features/report/components/shared-report-view", () => ({
  SharedReportView: ({ token }: Record<string, unknown>) => (
    <div data-testid="shared-report-view" data-token={String(token)} />
  ),
}));
vi.mock("@/features/admin/components/admin-console", () => ({
  AdminConsole: () => <div data-testid="admin-console" />,
}));
vi.mock("@/features/admin/components/admin-report-view", () => ({
  AdminReportView: ({ analysisId }: Record<string, unknown>) => (
    <div data-testid="admin-report-view" data-id={String(analysisId)} />
  ),
}));
vi.mock("@/features/coach/components/coach-students-view", () => ({
  CoachStudentsView: () => <div data-testid="coach-students-view" />,
}));
vi.mock("@/features/coach/components/coach-student-view", () => ({
  CoachStudentView: ({ studentId }: Record<string, unknown>) => (
    <div data-testid="coach-student-view" data-student={String(studentId)} />
  ),
}));
vi.mock("@/features/coach/components/coach-report-view", () => ({
  CoachReportView: ({ studentId, analysisId }: Record<string, unknown>) => (
    <div
      data-testid="coach-report-view"
      data-student={String(studentId)}
      data-id={String(analysisId)}
    />
  ),
}));
vi.mock("@/features/training/components/training-view", () => ({
  TrainingView: () => <div data-testid="training-view" />,
}));
vi.mock("@/features/account-settings/components/unsubscribe-view", () => ({
  UnsubscribeView: ({ token }: Record<string, unknown>) => (
    <div data-testid="unsubscribe-view" data-token={String(token)} />
  ),
}));

vi.mock("@/app/settings/settings-screen", () => ({
  SettingsScreen: ({ initialTab }: { initialTab?: string }) => (
    <div data-testid="settings-screen" data-tab={String(initialTab)} />
  ),
}));

async function renderPage(element: React.ReactNode) {
  const resolved = await element;
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <I18nProvider initialLocale="en" initialMessages={en}>
        {resolved}
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe("app routes smoke wiring", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders / with LandingPage", async () => {
    await renderPage(Home());
    expect(screen.getByTestId("landing")).toBeInTheDocument();
  });

  it("renders /login with parsed search params", async () => {
    const element = await LoginPage({
      searchParams: Promise.resolve({
        email: "a@b.com",
        next: "/compare",
        reason: "required",
        verified: "1",
      }),
    });
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        {element}
      </I18nProvider>,
    );
    expect(screen.getByTestId("auth-page-shell")).toBeInTheDocument();
    const form = screen.getByTestId("login-form");
    expect(form).toHaveAttribute("data-email", "a@b.com");
    expect(form).toHaveAttribute("data-next", "/compare");
    expect(form).toHaveAttribute("data-reason", "required");
    expect(form).toHaveAttribute("data-verified", "true");
  });

  it("renders /signup", async () => {
    await renderPage(SignupPage());
    expect(screen.getByTestId("signup-form")).toBeInTheDocument();
  });

  it("renders /verify-email with the email param", async () => {
    const searchParams = Promise.resolve({
      email: "verify@example.com",
      next: "/reports/analysis-1",
    });
    const element = await VerifyEmailPage({ searchParams });
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        {element}
      </I18nProvider>,
    );
    expect(screen.getByRole("status")).toHaveAttribute("aria-label", "loadingVerificationForm");
    expect(screen.getByRole("link")).toHaveAttribute("href", "/login?next=%2Freports%2Fanalysis-1");
    // VerifyEmailField is an async server component; invoke it directly since jsdom cannot render async components.
    const shellChildren = element.props.children as React.ReactNode[];
    const suspense = shellChildren.find(
      (child): child is React.ReactElement<{ children: React.ReactElement }> =>
        React.isValidElement(child) && child.type === Suspense,
    );
    if (!suspense) throw new Error("Suspense wrapper not found");
    const field = suspense.props.children as React.ReactElement<{
      searchParams: typeof searchParams;
    }>;
    const renderField = field.type as (props: {
      searchParams: typeof searchParams;
    }) => Promise<React.ReactElement>;
    const fieldElement = await renderField(field.props);
    cleanup();
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        {fieldElement}
      </I18nProvider>,
    );
    expect(screen.getByTestId("verify-email-form")).toHaveAttribute(
      "data-email",
      "verify@example.com",
    );
    expect(screen.getByTestId("verify-email-form")).toHaveAttribute(
      "data-next",
      "/reports/analysis-1",
    );
  });

  it("renders /forgot-password", async () => {
    await renderPage(ForgotPasswordPage());
    expect(screen.getByTestId("forgot-password-form")).toBeInTheDocument();
  });

  it("renders /reset-password with params", async () => {
    const element = await ResetPasswordPage({
      searchParams: Promise.resolve({ email: "r@x.com", token: "tok" }),
    });
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        {element}
      </I18nProvider>,
    );
    const form = screen.getByTestId("reset-password-form");
    expect(form).toHaveAttribute("data-email", "r@x.com");
    expect(form).toHaveAttribute("data-token", "tok");
  });

  it("renders /auth/callback with params", async () => {
    const element = await AuthCallbackPage({
      searchParams: Promise.resolve({ status: "success", email: "u@x.com" }),
    });
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        {element}
      </I18nProvider>,
    );
    const callback = screen.getByTestId("oauth-callback");
    expect(callback).toHaveTextContent('"status":"success"');
    expect(callback).toHaveTextContent('"email":"u@x.com"');
  });

  it("renders /dashboard inside auth", async () => {
    await renderPage(DashboardPage());
    expect(screen.getByTestId("app-header")).toBeInTheDocument();
    expect(screen.getByTestId("require-auth")).toBeInTheDocument();
    expect(screen.getByTestId("dashboard-view")).toBeInTheDocument();
  });

  it("renders /compare with initial ids", async () => {
    const element = await ComparePage({
      searchParams: Promise.resolve({ baseId: ["a1", "extra"], targetId: "b2" }),
    });
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        {element}
      </I18nProvider>,
    );
    const view = screen.getByTestId("compare-view");
    expect(view).toHaveAttribute("data-base", "a1");
    expect(view).toHaveAttribute("data-target", "b2");
  });

  it("renders /contests with handle param", async () => {
    const element = await ContestsPage({ searchParams: Promise.resolve({ handle: ["tourist"] }) });
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        {element}
      </I18nProvider>,
    );
    expect(screen.getByTestId("contests-view")).toHaveAttribute("data-handle", "tourist");
  });

  it("renders /contests/[contestId]", async () => {
    const element = await ContestDetailPage({
      params: Promise.resolve({ contestId: "c-1" }),
      searchParams: Promise.resolve({ handle: "alice" }),
    });
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        {element}
      </I18nProvider>,
    );
    const view = screen.getByTestId("contest-detail-view");
    expect(view).toHaveAttribute("data-contest", "c-1");
    expect(view).toHaveAttribute("data-handle", "alice");
  });

  it("renders /settings with tab", async () => {
    const element = await SettingsPage({ searchParams: Promise.resolve({ tab: "ai" }) });
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        {element}
      </I18nProvider>,
    );
    expect(screen.getByTestId("settings-screen")).toHaveAttribute("data-tab", "ai");
  });

  it("renders /reports/[analysisId]", async () => {
    const element = await ReportPage({ params: Promise.resolve({ analysisId: "an-1" }) });
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        {element}
      </I18nProvider>,
    );
    expect(screen.getByTestId("report-view")).toHaveAttribute("data-id", "an-1");
    expect(screen.getByTestId("app-header")).toBeInTheDocument();
  });

  it("renders /shared/[token]", async () => {
    const element = await SharedReportPage({ params: Promise.resolve({ token: "t-1" }) });
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        {element}
      </I18nProvider>,
    );
    expect(screen.getByTestId("shared-report-view")).toHaveAttribute("data-token", "t-1");
  });

  it("renders /admin behind admin RoleGate", async () => {
    await renderPage(AdminPage());
    expect(screen.getByTestId("role-gate")).toHaveAttribute("data-role", "admin");
    expect(screen.getByTestId("admin-console")).toBeInTheDocument();
  });

  it("renders /admin/analyses/[analysisId]", async () => {
    const element = await AdminReportPage({ params: Promise.resolve({ analysisId: "an-2" }) });
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        {element}
      </I18nProvider>,
    );
    expect(screen.getByTestId("role-gate")).toHaveAttribute("data-role", "admin");
    expect(screen.getByTestId("admin-report-view")).toHaveAttribute("data-id", "an-2");
  });

  it("renders /coach behind coach RoleGate", async () => {
    await renderPage(CoachPage());
    expect(screen.getByTestId("role-gate")).toHaveAttribute("data-role", "coach");
    expect(screen.getByTestId("coach-students-view")).toBeInTheDocument();
  });

  it("renders /coach/students/[studentId]", async () => {
    const element = await CoachStudentPage({ params: Promise.resolve({ studentId: "s-1" }) });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <I18nProvider initialLocale="en" initialMessages={en}>
          {element}
        </I18nProvider>
      </QueryClientProvider>,
    );
    expect(screen.getByTestId("role-gate")).toHaveAttribute("data-role", "coach");
    expect(screen.getByTestId("coach-student-view")).toHaveAttribute("data-student", "s-1");
  });

  it("renders /coach/students/[studentId]/analyses/[analysisId]", async () => {
    const element = await CoachReportPage({
      params: Promise.resolve({ studentId: "s-1", analysisId: "an-3" }),
    });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <I18nProvider initialLocale="en" initialMessages={en}>
          {element}
        </I18nProvider>
      </QueryClientProvider>,
    );
    const view = screen.getByTestId("coach-report-view");
    expect(view).toHaveAttribute("data-student", "s-1");
    expect(view).toHaveAttribute("data-id", "an-3");
  });

  it("renders /training", async () => {
    await renderPage(TrainingPage());
    expect(screen.getByTestId("training-view")).toBeInTheDocument();
  });

  for (const [path, Page] of [
    ["/about", AboutPage],
    ["/help", HelpPage],
    ["/privacy", PrivacyPage],
    ["/terms", TermsPage],
    ["/support", SupportPage],
  ] as const) {
    it(`renders static page ${path}`, async () => {
      await renderPage(Page());
      expect(screen.getByTestId("static-page-shell")).toBeInTheDocument();
    });
  }

  it("renders /icpc as a public page with the ICPC contest list", async () => {
    await renderPage(IcpcPage());
    expect(screen.getByTestId("static-page-shell")).toBeInTheDocument();
    expect(screen.getByTestId("icpc-contests-list")).toBeInTheDocument();
  });

  it("links About to the ICPC Gym page", async () => {
    await renderPage(AboutPage());
    expect(screen.getByRole("link", { name: "icpcLink" })).toHaveAttribute("href", "/icpc");
  });

  it("renders /demo as a fictional sample and labels the entered handle as illustrative", async () => {
    const element = await DemoPage({ searchParams: Promise.resolve({ handle: "tourist" }) });
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        {element}
      </I18nProvider>,
    );
    expect(screen.getByText(/handleLabel: sample_coder/)).toBeInTheDocument();
    expect(screen.getByText("visitorNote")).toBeInTheDocument();
    expect(screen.queryByTestId("demo-invalid-handle")).not.toBeInTheDocument();
  });

  it("ignores an invalid demo handle and shows a clear note instead of echoing it as valid", async () => {
    const element = await DemoPage({
      searchParams: Promise.resolve({ handle: "bad handle!" }),
    });
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        {element}
      </I18nProvider>,
    );
    expect(screen.getByTestId("demo-invalid-handle")).toHaveTextContent("invalidHandleNote");
    expect(screen.queryByTestId("demo-visitor-note")).not.toBeInTheDocument();
    expect(screen.queryByText(/bad handle!/)).not.toBeInTheDocument();
  });

  it("deepens the /demo sample with five coaching cards, missed opportunities, and a weekly plan", async () => {
    const element = await DemoPage({ searchParams: Promise.resolve({ handle: "tourist" }) });
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        {element}
      </I18nProvider>,
    );
    expect(screen.getAllByTestId("demo-coaching-card")).toHaveLength(5);
    expect(screen.getAllByTestId("demo-missed-item")).toHaveLength(3);
    expect(screen.getAllByTestId("demo-plan-item")).toHaveLength(6);
    const tokens = document.querySelectorAll<HTMLElement>("[data-bidi-token]");
    expect(tokens.length).toBeGreaterThan(20);
    for (const token of tokens) {
      expect(token).toHaveAttribute("dir", "ltr");
      expect(token.style.unicodeBidi).toBe("isolate");
    }
  });

  it("renders /unsubscribe with the token param", async () => {
    const element = await UnsubscribePage({
      searchParams: Promise.resolve({ token: "unsub-token" }),
    });
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        {element}
      </I18nProvider>,
    );
    expect(screen.getByTestId("unsubscribe-view")).toHaveAttribute("data-token", "unsub-token");
  });

  it("renders not-found", async () => {
    await renderPage(NotFound());
    expect(screen.getByTestId("auth-page-shell")).toBeInTheDocument();
  });

  it("renders /demo links with the server-safe button styles", async () => {
    const element = await DemoPage({ searchParams: Promise.resolve({}) });
    render(
      <I18nProvider initialLocale="en" initialMessages={en}>
        {element}
      </I18nProvider>,
    );
    expect(screen.getByRole("link", { name: "cta" })).toHaveClass("inline-flex");
    cleanup();
    await renderPage(NotFound());
    expect(screen.getByRole("link", { name: "home" })).toHaveClass("inline-flex");
  });
});

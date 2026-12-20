import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import en from "@/messages/en.json";
import { StaticPageShell } from "./static-page-shell";

const mocks = vi.hoisted(() => ({
  session: { data: undefined as unknown, isPending: false },
}));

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
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/about",
}));

vi.mock("next-intl/server", async () => {
  const messages = (await import("@/messages/en.json")).default as Record<string, unknown>;
  const lookup = (namespace: string, key: string) => {
    const root = namespace
      .split(".")
      .reduce<unknown>((value, part) => (value as Record<string, unknown>)?.[part], messages);
    const value = key
      .split(".")
      .reduce<unknown>((current, part) => (current as Record<string, unknown>)?.[part], root);
    return typeof value === "string" ? value : `${namespace}.${key}`;
  };
  return {
    getTranslations: async (namespace: string) => (key: string) => lookup(namespace, key),
  };
});

async function renderShell() {
  const element = await StaticPageShell({
    eyebrow: "About",
    title: "About Upsolve",
    children: <p>body</p>,
  });
  return render(
    <I18nProvider initialLocale="en" initialMessages={en}>
      {element}
    </I18nProvider>,
  );
}

describe("StaticPageShell", () => {
  beforeEach(() => {
    mocks.session = { data: undefined, isPending: false };
  });

  afterEach(() => cleanup());

  it("renders primary navigation, legal footer, and auth links for guests", async () => {
    await renderShell();

    const header = document.querySelector("header") as HTMLElement;
    for (const [name, href] of [
      ["Home", "/"],
      ["Help & Methodology", "/help"],
      ["Privacy", "/privacy"],
      ["Terms", "/terms"],
      ["Support", "/support"],
    ] as const) {
      const links = screen.getAllByRole("link", { name });
      expect(links.some((link) => link.getAttribute("href") === href)).toBe(true);
    }
    expect(screen.getAllByRole("link", { name: "Log in" })[0]).toHaveAttribute("href", "/login");
    expect(screen.getAllByRole("link", { name: "Sign up" })[0]).toHaveAttribute("href", "/signup");
    expect(screen.queryByRole("link", { name: "Dashboard" })).not.toBeInTheDocument();
    expect(header).toBeInTheDocument();
    expect(document.querySelector("footer")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute("href", "/about");
  });

  it("avoids showing guest auth links while the session request is pending", async () => {
    mocks.session = { data: undefined, isPending: true };
    await renderShell();

    expect(screen.queryByRole("link", { name: "Log in" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Sign up" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Dashboard" })).not.toBeInTheDocument();
  });

  it("shows the dashboard link only when the session resolves", async () => {
    mocks.session = {
      data: { id: "user-1", username: "coder" },
      isPending: false,
    };
    await renderShell();

    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/dashboard");
    expect(screen.queryByRole("link", { name: "Log in" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Sign up" })).not.toBeInTheDocument();
  });
});

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import en from "@/messages/en.json";
import { IcpcContestsList } from "./icpc-contests-list";

const mocks = vi.hoisted(() => ({
  listIcpcContests: vi.fn(),
}));

vi.mock("@/features/contests/api", async () => {
  const actual =
    await vi.importActual<typeof import("@/features/contests/api")>("@/features/contests/api");
  return { ...actual, listIcpcContests: mocks.listIcpcContests };
});

const messages = {
  ...en,
  StaticPages: {
    ...en.StaticPages,
    icpc: {
      loading: "Loading ICPC contests…",
      error: "Could not load ICPC contests from Codeforces. Try again.",
      retrying: "Retrying…",
      retry: "Try again",
      empty: "No ICPC contests are listed right now.",
      contestIdLabel: "Contest ID",
      startLabel: "Start",
      durationLabel: "Duration",
      openLink: "Open in Codeforces Gym",
    },
  },
};

function renderList() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nProvider initialLocale="en" initialMessages={messages as typeof en}>
        <IcpcContestsList />
      </I18nProvider>
    </QueryClientProvider>,
  );
}

describe("IcpcContestsList", () => {
  beforeEach(() => {
    mocks.listIcpcContests.mockReset();
  });
  afterEach(cleanup);

  it("renders ICPC contests with phase, date, duration, and gym link", async () => {
    mocks.listIcpcContests.mockResolvedValueOnce({
      contests: [
        {
          contestId: 105000,
          name: "ICPC Regional 2027",
          phase: "BEFORE",
          startTimeSeconds: 1767225600,
          durationSeconds: 18000,
          url: "https://codeforces.com/gym/105000",
        },
      ],
    });
    renderList();

    expect(await screen.findByRole("heading", { name: "ICPC Regional 2027" })).toBeInTheDocument();
    expect(screen.getByText("BEFORE")).toBeInTheDocument();
    expect(screen.getByText(/Contest ID:/)).toHaveTextContent("#105000");
    expect(screen.getByText(/Start:/)).not.toHaveTextContent("—");
    expect(screen.getByText(/Duration:/)).toHaveTextContent("5.0h");
    expect(screen.getByRole("link", { name: "Open in Codeforces Gym" })).toHaveAttribute(
      "href",
      "https://codeforces.com/gym/105000",
    );
  });

  it("omits the start date when the API provides no start time", async () => {
    mocks.listIcpcContests.mockResolvedValueOnce({
      contests: [
        {
          contestId: 105001,
          name: "ICPC Warmup",
          phase: "FINISHED",
          startTimeSeconds: null,
          durationSeconds: 7200,
          url: "https://codeforces.com/gym/105001",
        },
      ],
    });
    renderList();

    expect(await screen.findByRole("heading", { name: "ICPC Warmup" })).toBeInTheDocument();
    expect(screen.queryByText(/Start:/)).not.toBeInTheDocument();
  });

  it("shows an error state and retries", async () => {
    const user = userEvent.setup();
    mocks.listIcpcContests
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({ contests: [] });
    renderList();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load ICPC contests from Codeforces. Try again.",
    );
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("No ICPC contests are listed right now.")).toBeInTheDocument();
    expect(mocks.listIcpcContests).toHaveBeenCalledTimes(2);
  });

  it("shows an honest empty state", async () => {
    mocks.listIcpcContests.mockResolvedValueOnce({ contests: [] });
    renderList();

    expect(await screen.findByText("No ICPC contests are listed right now.")).toBeInTheDocument();
  });
});

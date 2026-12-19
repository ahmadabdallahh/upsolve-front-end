import { cleanup, render, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import type { AnalysisReport } from "@/lib/api/contracts";
import { ReportTopicStrengthMap } from "./report-topic-strength-map";
import { ReportRecommendedProblems } from "./report-recommended-problems";
import en from "@/messages/en.json";

function renderIntl(ui: ReactElement) {
  return render(
    <I18nProvider initialLocale="en" initialMessages={en}>
      {ui}
    </I18nProvider>,
  );
}

const topics: NonNullable<AnalysisReport["topicStrengthMap"]> = [
  {
    tag: "dp",
    state: "strong",
    solveRate: 0.8,
    attemptedProblems: 10,
    solvedProblems: 8,
    recentAcceptanceRate: 0.9,
    earlierAcceptanceRate: 0.5,
    trendDelta: 0.4,
  },
  {
    tag: "graphs",
    state: "improving",
    solveRate: 0.4,
    attemptedProblems: 5,
    solvedProblems: 2,
    recentAcceptanceRate: 0.6,
    earlierAcceptanceRate: 0.2,
    trendDelta: 0.4,
  },
  {
    tag: "number theory",
    state: "weak",
    solveRate: null,
    attemptedProblems: 3,
    solvedProblems: 0,
    recentAcceptanceRate: null,
    earlierAcceptanceRate: null,
    trendDelta: null,
  },
];

const problems: NonNullable<AnalysisReport["recommendedProblems"]> = [
  {
    contestId: 1920,
    problemIndex: "C",
    problemIdentity: "1920C",
    title: "Partitioning the Array",
    rating: 1600,
    tags: ["math", "number theory"],
    reason: "Strengthens number theory, a topic with a low solve rate.",
    url: "https://codeforces.com/problemset/problem/1920/C",
  },
];

describe("report topic strength map", () => {
  afterEach(cleanup);

  it("shows legend counts and topic cards with state, rates, and trend", () => {
    renderIntl(<ReportTopicStrengthMap items={topics} />);
    expect(screen.getByRole("heading", { name: "Topic strength map" })).toBeInTheDocument();

    const legend = screen.getByRole("list", { name: "Topic strength summary" });
    const legendItems = within(legend).getAllByRole("listitem");
    expect(legendItems).toHaveLength(3);
    expect(within(legendItems[0]).getByText("Strong")).toBeInTheDocument();
    expect(within(legendItems[0]).getByText("1")).toBeInTheDocument();
    expect(within(legendItems[1]).getByText("Improving")).toBeInTheDocument();
    expect(within(legendItems[2]).getByText("Weak")).toBeInTheDocument();

    const strongCard = screen.getByRole("listitem", { name: "dp — Strong" });
    expect(within(strongCard).getByText("Strong")).toBeInTheDocument();
    expect(within(strongCard).getByText("80%")).toBeInTheDocument();
    expect(within(strongCard).getByText("10")).toBeInTheDocument();
    expect(within(strongCard).getByText("8")).toBeInTheDocument();
    expect(within(strongCard).getByText("90%")).toBeInTheDocument();
    expect(within(strongCard).getByText("50%")).toBeInTheDocument();
    expect(within(strongCard).getByText("+40.0 pp")).toBeInTheDocument();

    expect(screen.getByRole("listitem", { name: "graphs — Improving" })).toBeInTheDocument();
    const weakCard = screen.getByRole("listitem", { name: "number theory — Weak" });
    expect(within(weakCard).getByText("Weak")).toBeInTheDocument();
    expect(within(weakCard).getAllByText("—").length).toBeGreaterThanOrEqual(4);
  });

  it("shows a legacy empty state mentioning a new analysis when the map is missing", () => {
    renderIntl(<ReportTopicStrengthMap items={undefined} />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("No topic strength data");
    expect(status).toHaveTextContent("Run a new analysis");
  });

  it("shows neutral no-data copy for a new report with an empty map", () => {
    renderIntl(<ReportTopicStrengthMap items={[]} />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("No topic strength states");
    expect(status).not.toHaveTextContent("Run a new analysis");
  });

  it("handles duplicate topic tags and renders LTR data", () => {
    renderIntl(<ReportTopicStrengthMap items={[...topics, { ...topics[0], tag: "dp" }]} />);
    expect(screen.getAllByRole("listitem", { name: "dp — Strong" })).toHaveLength(2);
    expect(screen.getAllByText("dp")[0]).toHaveAttribute("dir", "ltr");
  });
});

describe("report recommended problems", () => {
  afterEach(cleanup);

  it("shows problem metadata, tags, reason, and an external link", () => {
    renderIntl(<ReportRecommendedProblems items={problems} />);
    expect(screen.getByRole("heading", { name: "Problems to solve next" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Recommended problems" })).toBeInTheDocument();

    const card = screen.getByRole("article", { name: "Recommendation 1: Partitioning the Array" });
    expect(within(card).getByText("Partitioning the Array")).toBeInTheDocument();
    expect(within(card).getByText("Contest 1920 · C")).toBeInTheDocument();
    expect(within(card).getByText("1,600")).toBeInTheDocument();
    expect(within(card).getByText("math")).toBeInTheDocument();
    expect(within(card).getByText("number theory")).toBeInTheDocument();
    expect(within(card).getByText(problems[0].reason)).toBeInTheDocument();

    const linkName = "Open problem: Partitioning the Array (opens in a new tab)";
    const link = within(card).getByRole("link", { name: linkName });
    expect(link).toHaveAttribute("href", problems[0].url);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveAttribute("title", linkName);
    expect(link).toHaveTextContent("Open problem");
    expect(within(card).getByText("Partitioning the Array")).toHaveAttribute("dir", "ltr");
    expect(within(card).getByText("math")).toHaveAttribute("dir", "ltr");
  });

  it("falls back to Codeforces when the URL is unsafe and handles null rating with empty tags", () => {
    renderIntl(
      <ReportRecommendedProblems
        items={[{ ...problems[0], url: "javascript:alert(1)", rating: null, tags: [] }]}
      />,
    );
    const card = screen.getByRole("article", { name: "Recommendation 1: Partitioning the Array" });
    expect(within(card).getByRole("link")).toHaveAttribute("href", "https://codeforces.com");
    expect(within(card).getAllByText("—")).toHaveLength(2);
  });

  it("shows a legacy empty state when recommended problems are missing", () => {
    renderIntl(<ReportRecommendedProblems items={undefined} />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("No recommended problems");
    expect(status).toHaveTextContent("Run a new analysis");
  });

  it("shows neutral no-data copy for a new report with an empty list", () => {
    renderIntl(<ReportRecommendedProblems items={[]} />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("No recommended problems for this analysis");
    expect(status).not.toHaveTextContent("Run a new analysis");
  });
});

import { cleanup, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import ar from "@/messages/ar.json";
import type { AnalysisReport } from "@/lib/api/contracts";
import { ReportTopicStrengthMap } from "./report-topic-strength-map";
import { ReportRecommendedProblems } from "./report-recommended-problems";

function renderArabic(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="ar" messages={ar} timeZone="UTC">
      {ui}
    </NextIntlClientProvider>,
  );
}

const topic: NonNullable<AnalysisReport["topicStrengthMap"]>[number] = {
  tag: "dp",
  state: "strong",
  solveRate: 0.8,
  attemptedProblems: 10,
  solvedProblems: 8,
  recentAcceptanceRate: 0.9,
  earlierAcceptanceRate: 0.5,
  trendDelta: 0.4,
};

const problem: NonNullable<AnalysisReport["recommendedProblems"]>[number] = {
  contestId: 1920,
  problemIndex: "C",
  problemIdentity: "1920C",
  title: "Partitioning the Array",
  rating: 1600,
  tags: ["math"],
  reason: "Practice.",
  url: "https://codeforces.com/problemset/problem/1920/C",
};

describe("report insights Arabic and RTL", () => {
  afterEach(cleanup);

  it("uses the Arabic percentage-point unit and correct grammar with LTR data", () => {
    renderArabic(<ReportTopicStrengthMap items={[topic]} />);
    expect(screen.getByText("المسائل المُحاوَلة")).toBeInTheDocument();
    expect(screen.getByText(/\+40\.0/)).toHaveTextContent("نقطة مئوية");
    expect(screen.getByText("dp")).toHaveAttribute("dir", "ltr");
    expect(screen.getByText(/\+40\.0/)).toHaveAttribute("dir", "ltr");
    expect(screen.getAllByText("80%")[0]).toHaveAttribute("dir", "ltr");
  });

  it("marks Latin problem data LTR and exposes the visible link label", () => {
    renderArabic(<ReportRecommendedProblems items={[problem]} />);
    const card = screen.getByRole("article");
    const title = within(card).getByText("Partitioning the Array");
    expect(title).toHaveAttribute("dir", "ltr");
    expect(within(card).getByText("المسابقة 1920 · C")).toHaveAttribute("dir", "ltr");
    expect(within(card).getByText("1,600")).toHaveAttribute("dir", "ltr");
    expect(within(card).getByText("math").closest("ul")).toHaveAttribute("dir", "ltr");

    const link = within(card).getByRole("link", {
      name: "فتح المسألة: Partitioning the Array (يفتح في تبويب جديد)",
    });
    expect(link).toHaveAttribute(
      "title",
      "فتح المسألة: Partitioning the Array (يفتح في تبويب جديد)",
    );
    expect(link).toHaveTextContent("فتح المسألة");
  });
});

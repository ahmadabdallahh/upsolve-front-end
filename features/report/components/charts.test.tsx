import { cleanup, render, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { I18nProvider } from "@/components/i18n-provider";
import type { RatingChartDatum } from "../helpers";
import { toRateBarDatum } from "../helpers";
import { RateBarChart } from "./rate-bar-chart";
import { RatingProgressionChart } from "./rating-chart";
import en from "@/messages/en.json";

function renderIntl(ui: ReactElement) {
  return render(
    <I18nProvider initialLocale="en" initialMessages={en}>
      {ui}
    </I18nProvider>,
  );
}

const ratingDatum: RatingChartDatum = {
  contestId: 1,
  contestName: "Early Contest",
  date: "2026-01-01T10:00:00.000Z",
  timestamp: Date.parse("2026-01-01T10:00:00.000Z"),
  dateLabel: "Jan 1, 26",
  ratingBefore: 1400,
  ratingAfter: 1500,
  change: 100,
};

describe("report charts", () => {
  afterEach(cleanup);

  it("shows an empty state when rating data is empty", () => {
    renderIntl(
      <RatingProgressionChart data={[]} summary="No rated contests in this analysis window." />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("No rating progression");
  });

  it("keeps the rating data table as the accessible fallback", () => {
    renderIntl(<RatingProgressionChart data={[ratingDatum]} summary="1 rated contest." />);
    const table = screen.getByRole("table");
    expect(within(table).getByText("Early Contest")).toBeInTheDocument();
    expect(within(table).getByText("Jan 1, 26")).toBeInTheDocument();
    expect(within(table).getByText("+100")).toBeInTheDocument();
  });

  it("shows an empty state when rate data is empty", () => {
    renderIntl(
      <RateBarChart
        data={[]}
        summary="No topic data."
        tableCaption="Solve rate by topic"
        emptyTitle="No topic data"
        emptyDescription="No topics were recorded."
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("No topic data");
  });

  it("keeps the rate data table as the accessible fallback", () => {
    renderIntl(
      <RateBarChart
        data={[toRateBarDatum("graphs", 0.5)]}
        summary="1 topic shown."
        tableCaption="Solve rate by topic"
        emptyTitle="No topic data"
        emptyDescription="No topics were recorded."
      />,
    );
    const table = screen.getByRole("table");
    expect(within(table).getByText("graphs")).toBeInTheDocument();
    expect(within(table).getByText("50%")).toBeInTheDocument();
  });
});

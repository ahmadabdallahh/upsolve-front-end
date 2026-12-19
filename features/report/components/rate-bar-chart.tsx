"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import { EmptyState } from "@/components/ui/state-panel";
import type { RateBarDatum } from "../helpers";

function RateTooltip({ active, payload }: Partial<TooltipContentProps<number, string>>) {
  const t = useTranslations("Report.rateChart");
  if (!active || !payload?.length) return null;
  const datum = payload[0].payload as RateBarDatum;
  return (
    <div className="border border-[var(--line-2)] bg-[var(--surface)] p-3 font-mono text-xs text-[var(--text)] shadow-card-sm">
      <p className="font-semibold uppercase tracking-[0.06em]">{datum.label}</p>
      <p className="mt-1 text-[var(--text-2)]">{t("solveRateLabel", { rate: datum.rateLabel })}</p>
      {datum.rawRate === null ? (
        <p className="mt-1 text-[var(--muted)]">{t("noAttempted")}</p>
      ) : null}
    </div>
  );
}

export function RateBarChart({
  data,
  summary,
  tableCaption,
  emptyTitle,
  emptyDescription,
}: {
  data: RateBarDatum[];
  summary: string;
  tableCaption: string;
  emptyTitle: string;
  emptyDescription: string;
}) {
  const t = useTranslations("Report.rateChart");
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(max-width: 540px)");
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);
  if (data.length === 0) {
    return <EmptyState headingLevel={3} title={emptyTitle} description={emptyDescription} />;
  }

  const height = Math.max(240, data.length * 40 + 56);

  return (
    <figure className="grid gap-4">
      <div
        role="region"
        aria-label={tableCaption}
        className="w-full min-w-0 overflow-hidden border border-[var(--line)] bg-[var(--surface)] p-3"
      >
        <ResponsiveContainer width="100%" height={height}>
          <BarChart
            layout="vertical"
            data={data}
            margin={{ top: 4, right: narrow ? 12 : 28, bottom: 4, left: 4 }}
            barCategoryGap="28%"
            accessibilityLayer={false}
          >
            <CartesianGrid stroke="var(--line)" strokeDasharray="2 4" horizontal={false} />
            <XAxis
              type="number"
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tickFormatter={(value: number) => `${value}%`}
              tickLine={false}
              axisLine={{ stroke: "var(--line-2)" }}
              tick={{ fill: "var(--text-2)", fontSize: 12, fontFamily: "var(--font-geist-mono)" }}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={narrow ? 76 : 128}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--text-2)", fontSize: 12, fontFamily: "var(--font-geist-mono)" }}
              tickFormatter={(label: string) => {
                const max = narrow ? 10 : 18;
                return label.length > max ? `${label.slice(0, max - 1)}…` : label;
              }}
            />
            <Tooltip
              content={<RateTooltip />}
              cursor={{ fill: "var(--surface-2)" }}
              contentStyle={{
                background: "transparent",
                border: "none",
                padding: 0,
                boxShadow: "none",
              }}
            />
            <Bar dataKey="ratePercent" name={t("solveRate")} isAnimationActive={false}>
              {data.map((datum) => (
                <Cell
                  key={datum.label}
                  fill={datum.rawRate === null ? "var(--line-2)" : "var(--accent)"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="text-sm leading-6 text-[var(--text-2)]">{summary}</figcaption>
      <details className="border border-[var(--line)] bg-[var(--surface)]">
        <summary className="cursor-pointer px-4 py-3 font-mono text-label-strong font-semibold uppercase tracking-[0.1em] text-[var(--text-2)] hover:text-[var(--accent)]">
          {t("details")}
        </summary>
        <div
          role="region"
          aria-label={tableCaption}
          className="max-h-80 overflow-auto border-t border-[var(--line)]"
        >
          <table className="w-full border-collapse text-start text-sm">
            <caption className="px-4 pt-3 pb-2 text-start font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--muted)]">
              {tableCaption}
            </caption>
            <thead>
              <tr className="border-b border-[var(--line-2)] font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--muted)]">
                <th scope="col" className="px-4 py-2 font-medium">
                  {t("group")}
                </th>
                <th scope="col" className="px-4 py-2 text-end font-medium">
                  {t("solveRate")}
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.label} className="border-b border-[var(--line)] last:border-b-0">
                  <th scope="row" className="px-4 py-2 font-normal">
                    {row.label}
                  </th>
                  <td className="mono-number px-4 py-2 text-end">{row.rateLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

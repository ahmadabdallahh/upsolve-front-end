"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import { EmptyState } from "@/components/ui/state-panel";
import { formatSigned } from "../helpers";
import type { RatingChartDatum } from "../helpers";

function RatingTooltip({ active, payload }: Partial<TooltipContentProps<number, string>>) {
  if (!active || !payload?.length) return null;
  const datum = payload[0].payload as RatingChartDatum;
  return (
    <div className="max-w-64 border border-[var(--line-2)] bg-[var(--surface)] p-3 font-mono text-xs text-[var(--text)] shadow-[4px_4px_0_var(--shadow-color)]">
      <p className="font-semibold uppercase tracking-[0.06em]">{datum.contestName}</p>
      <p className="mt-1 text-[var(--muted)]">{datum.dateLabel}</p>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
        <dt className="text-[var(--muted)]">Before</dt>
        <dd className="text-right">{datum.ratingBefore}</dd>
        <dt className="text-[var(--muted)]">After</dt>
        <dd className="text-right">{datum.ratingAfter}</dd>
        <dt className="text-[var(--muted)]">Change</dt>
        <dd className="text-right">{formatSigned(datum.change)}</dd>
      </dl>
    </div>
  );
}

export function RatingProgressionChart({
  data,
  summary,
}: {
  data: RatingChartDatum[];
  summary: string;
}) {
  if (data.length === 0) {
    return (
      <EmptyState
        title="No rating progression"
        description="No rated contests were recorded in this analysis window. Contest rating changes will chart here when available."
      />
    );
  }

  const labelsByContestId = new Map(data.map((datum) => [datum.contestId, datum.dateLabel]));

  return (
    <figure className="grid gap-4">
      <div className="min-h-[320px] w-full min-w-0 border border-[var(--line)] bg-[var(--surface)] p-3">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data} margin={{ top: 12, right: 16, bottom: 4, left: 0 }} accessibilityLayer>
            <CartesianGrid stroke="var(--line)" strokeDasharray="2 4" vertical={false} />
            <XAxis
              dataKey="contestId"
              tickFormatter={(value: number) => labelsByContestId.get(value) ?? String(value)}
              tickLine={false}
              axisLine={{ stroke: "var(--line-2)" }}
              tick={{ fill: "var(--muted)", fontSize: 11, fontFamily: "var(--font-geist-mono)" }}
              minTickGap={28}
              interval="preserveStartEnd"
            />
            <YAxis
              domain={["auto", "auto"]}
              allowDecimals={false}
              width={44}
              tickLine={false}
              axisLine={{ stroke: "var(--line-2)" }}
              tick={{ fill: "var(--muted)", fontSize: 11, fontFamily: "var(--font-geist-mono)" }}
            />
            <Tooltip
              content={<RatingTooltip />}
              cursor={{ stroke: "var(--line-2)", strokeWidth: 1 }}
              contentStyle={{ background: "transparent", border: "none", padding: 0, boxShadow: "none" }}
            />
            <Line
              type="monotone"
              dataKey="ratingAfter"
              name="Rating"
              stroke="var(--accent)"
              strokeWidth={2}
              dot={{ r: 3, fill: "var(--surface)", stroke: "var(--accent)", strokeWidth: 2 }}
              activeDot={{ r: 5, fill: "var(--accent)", stroke: "var(--surface)", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="text-sm leading-6 text-[var(--text-2)]">{summary}</figcaption>
      <details className="border border-[var(--line)] bg-[var(--surface)]">
        <summary className="cursor-pointer px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-2)] hover:text-[var(--accent)]">
          View rating progression data table
        </summary>
        <div className="overflow-x-auto border-t border-[var(--line)]">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <caption className="px-4 pt-3 pb-2 text-left font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
              Rating progression by contest ({data.length})
            </caption>
            <thead>
              <tr className="border-b border-[var(--line-2)] font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
                <th scope="col" className="px-4 py-2 font-medium">Contest</th>
                <th scope="col" className="px-4 py-2 font-medium">Date</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">Before</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">After</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">Change</th>
              </tr>
            </thead>
            <tbody className="mono-number">
              {data.map((row) => (
                <tr key={`${row.contestId}-${row.date}`} className="border-b border-[var(--line)] last:border-b-0">
                  <th scope="row" className="px-4 py-2 font-normal">
                    <span className="block">{row.contestName}</span>
                    <span className="font-mono text-[10px] text-[var(--muted)]">#{row.contestId}</span>
                  </th>
                  <td className="px-4 py-2 text-[var(--text-2)]">{row.dateLabel}</td>
                  <td className="px-4 py-2 text-right">{row.ratingBefore}</td>
                  <td className="px-4 py-2 text-right">{row.ratingAfter}</td>
                  <td className="px-4 py-2 text-right">{formatSigned(row.change)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

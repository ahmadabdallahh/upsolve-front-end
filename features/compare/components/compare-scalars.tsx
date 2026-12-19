"use client";

import { useLocale, useTranslations } from "next-intl";
import type { CompareScalarGroup } from "@/lib/api/contracts";
import { directionSymbol, formatMetricDelta, formatMetricValue, metricLabel } from "../format";

function ScalarGroupPanel({ title, group }: { title: string; group: CompareScalarGroup }) {
  const t = useTranslations("Compare");
  const locale = useLocale();
  const entries = Object.entries(group);
  return (
    <section className="border border-[var(--line)] bg-[var(--surface)]">
      <h3 className="border-b border-[var(--line-2)] px-4 py-3 font-mono text-label-strong font-semibold uppercase tracking-[0.12em] text-[var(--text-2)]">
        {title}
      </h3>
      {entries.length === 0 ? (
        <p className="px-4 py-4 text-sm text-[var(--muted)]">{t("noMetrics")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-start text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] font-mono text-label-strong uppercase tracking-[0.1em] text-[var(--muted)]">
                <th scope="col" className="px-4 py-2 text-start font-medium">
                  {t("metricColumn")}
                </th>
                <th scope="col" className="px-4 py-2 text-end font-medium">
                  {t("baseColumn")}
                </th>
                <th scope="col" className="px-4 py-2 text-end font-medium">
                  {t("targetColumn")}
                </th>
                <th scope="col" className="px-4 py-2 text-end font-medium">
                  {t("deltaColumn")}
                </th>
                <th scope="col" className="px-4 py-2 text-start font-medium">
                  {t("directionColumn")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {entries.map(([key, scalar]) => (
                <tr key={key}>
                  <th
                    scope="row"
                    className="px-4 py-2.5 text-start font-medium text-[var(--text-2)]"
                  >
                    {metricLabel(key, (name, values) => t(name, values))}
                  </th>
                  <td className="mono-number px-4 py-2.5 text-end">
                    {formatMetricValue(key, scalar.base, locale)}
                  </td>
                  <td className="mono-number px-4 py-2.5 text-end font-semibold">
                    {formatMetricValue(key, scalar.target, locale)}
                  </td>
                  <td className="mono-number px-4 py-2.5 text-end text-[var(--text-2)]">
                    {formatMetricDelta(key, scalar)}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="inline-flex items-center gap-1.5 font-mono text-label-strong uppercase tracking-[0.06em] text-[var(--text-2)]">
                      <span aria-hidden>{directionSymbol(scalar.direction)}</span>
                      {t(`direction.${scalar.direction}`)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function CompareScalars({
  scalar,
}: {
  scalar: {
    activityMetrics: CompareScalarGroup;
    performanceMetrics: CompareScalarGroup;
    consistencyMetrics: CompareScalarGroup;
  };
}) {
  const t = useTranslations("Compare");
  return (
    <section aria-labelledby="compare-metrics-heading" className="grid gap-5">
      <header className="grid gap-2">
        <p className="eyebrow">{t("metricsEyebrow")}</p>
        <h2
          id="compare-metrics-heading"
          className="text-2xl font-extrabold uppercase leading-none tracking-[-0.03em] sm:text-3xl"
        >
          {t("metricsTitle")}
        </h2>
        <p className="max-w-3xl text-sm leading-6 text-[var(--text-2)]">
          {t("metricsDescription")}
        </p>
      </header>
      <div className="grid gap-4">
        <ScalarGroupPanel title={t("groups.activityMetrics")} group={scalar.activityMetrics} />
        <ScalarGroupPanel
          title={t("groups.performanceMetrics")}
          group={scalar.performanceMetrics}
        />
        <ScalarGroupPanel
          title={t("groups.consistencyMetrics")}
          group={scalar.consistencyMetrics}
        />
      </div>
    </section>
  );
}

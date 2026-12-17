"use client";

import { useTranslations } from "next-intl";

const stats = [
  { index: "S.01", value: "1,284,930", target: 1284930, plain: false, labelKey: "problemsSolved" },
  { index: "S.02", value: "84,317", target: 84317, plain: false, labelKey: "activeCompetitors" },
  { index: "S.03", value: "312,608", target: 312608, plain: false, labelKey: "trainingSessions" },
  { index: "S.04", value: "148", target: 148, plain: true, labelKey: "topicsTracked" },
] as const;

export function StatsSection() {
  const t = useTranslations("Landing.stats");

  return (
    <div className="stats">
      <div className="wrap stats-in">
        {stats.map((stat) => (
          <div className="stat" key={stat.index}>
            <span className="sidx">{stat.index}</span>
            <strong data-count={stat.target} data-plain={stat.plain ? "1" : undefined}>
              {stat.value}
            </strong>
            <span>{t(stat.labelKey)}</span>
          </div>
        ))}
      </div>
      <p className="wrap snote">{t("note")}</p>
    </div>
  );
}

"use client";

import { useTranslations } from "next-intl";

const stats = [
  { index: "S.01", value: "5", target: 5, labelKey: "aiSections" },
  { index: "S.02", value: "5–7", target: 0, labelKey: "weeklyPlan" },
  { index: "S.03", value: "12", target: 12, labelKey: "metrics" },
  { index: "S.04", value: "EN / AR", target: 0, labelKey: "languages" },
] as const;

export function StatsSection() {
  const t = useTranslations("Landing.stats");

  return (
    <div className="stats">
      <div className="wrap stats-in">
        {stats.map((stat) => (
          <div className="stat" key={stat.index}>
            <span className="sidx">{stat.index}</span>
            <strong
              aria-hidden={stat.target > 0 ? "true" : undefined}
              data-count={stat.target > 0 ? stat.target : undefined}
              data-plain={stat.target > 0 ? "1" : undefined}
            >
              {stat.value}
            </strong>
            <span aria-hidden={stat.target > 0 ? "true" : undefined}>{t(stat.labelKey)}</span>
            {stat.target > 0 ? (
              <span className="sr-only">{`${stat.value} ${t(stat.labelKey)}`}</span>
            ) : null}
          </div>
        ))}
      </div>
      <p className="wrap snote">{t("note")}</p>
    </div>
  );
}

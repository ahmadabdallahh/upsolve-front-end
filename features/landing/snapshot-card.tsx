"use client";

import { useTranslations } from "next-intl";

const bars = [40, 68, 30, 90, 54, 22, 36];

export function SnapshotCard() {
  const t = useTranslations("Landing.snapshot");
  const days = t.raw("days") as string[];

  return (
    <div className="kcard" role="img" aria-label={t("ariaLabel")}>
      <div className="kcard-core">
        <div className="khead">
          <span>{t("seasonSnapshot")}</span>
          <b>{t("sample")}</b>
        </div>
        <div className="krate">
          <strong dir="ltr">1,842</strong>
          <em dir="ltr">+124</em>
        </div>
        <div className="kspark">
          <svg viewBox="0 0 300 52" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="v7g" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--accent)" stopOpacity=".28" />
                <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M0 42 L30 36 L60 39 L90 28 L120 32 L150 22 L180 25 L210 15 L240 18 L270 9 L300 12 L300 52 L0 52 Z"
              fill="url(#v7g)"
            />
            <path
              className="pline"
              d="M0 42 L30 36 L60 39 L90 28 L120 32 L150 22 L180 25 L210 15 L240 18 L270 9 L300 12"
              fill="none"
              strokeWidth="1.8"
              strokeLinecap="square"
            />
          </svg>
        </div>
        <div className="kgrid">
          <div>
            <span className="tk">{t("activity")}</span>
            <div className="bars" aria-hidden="true">
              {bars.map((height, index) => (
                <span key={`${days[index]}-${index}`}>
                  <i style={{ "--h": `${height}%` } as React.CSSProperties} />
                  <b dir="ltr">{days[index]}</b>
                </span>
              ))}
            </div>
          </div>
          <div>
            <div className="kgoal">
              <div className="donut">
                <svg viewBox="0 0 52 52" aria-hidden="true">
                  <circle cx="26" cy="26" r="21" fill="none" stroke="var(--line)" strokeWidth="4" />
                  <circle
                    className="pring"
                    cx="26"
                    cy="26"
                    r="21"
                    fill="none"
                    strokeWidth="4"
                    strokeLinecap="butt"
                    strokeDasharray="131.9"
                    strokeDashoffset="42"
                  />
                </svg>
                <b dir="ltr">68%</b>
              </div>
              <div>
                <strong dir="ltr">34 / 50</strong>
                <span>{t("weeklyGoal")}</span>
              </div>
            </div>
            <div className="trow">
              <span>{t("dp")}</span>
              <em dir="ltr">82%</em>
            </div>
            <div className="tline">
              <i style={{ width: "82%" }} />
            </div>
            <div className="trow">
              <span>{t("graphs")}</span>
              <em dir="ltr">64%</em>
            </div>
            <div className="tline">
              <i style={{ width: "64%" }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

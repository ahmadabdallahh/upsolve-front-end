"use client";

import { ChartLine, Link as LinkIcon, TrendUp } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";

const steps = [
  { key: "connect", icon: LinkIcon },
  { key: "analyze", icon: ChartLine },
  { key: "improve", icon: TrendUp },
] as const;

export function StepsSection() {
  const t = useTranslations("Landing.steps");

  return (
    <section className="pinsec" id="v7-how">
      <div className="panwrap" role="region" aria-labelledby="v7-how-title" tabIndex={0}>
        <div className="panhead wrap">
          <div>
            <h2 id="v7-how-title">{t("title")}</h2>
            <p className="panhead-sub">{t("subtitle")}</p>
          </div>
          <span className="hint">{t("scrollHint")}</span>
        </div>
        <div className="pantrack">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <article className="slide" key={step.key}>
                <div className="slide-core">
                  <div className="slab">
                    <span>{t(`${step.key}Label`)}</span>
                    <Icon size={20} weight="light" aria-hidden />
                  </div>
                  <div>
                    <h3>{t(`${step.key}Title`)}</h3>
                    <p>{t(`${step.key}Body`)}</p>
                    <div className="sline" />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

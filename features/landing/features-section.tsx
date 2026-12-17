"use client";

import { Brain, Lightbulb, ListChecks, Pulse } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";

const features = [
  { key: "analytics", icon: Pulse },
  { key: "tracking", icon: ListChecks },
  { key: "intelligence", icon: Brain },
  { key: "insights", icon: Lightbulb },
] as const;

export function FeaturesSection() {
  const t = useTranslations("Landing.features");

  return (
    <section className="sect" id="v7-features">
      <div className="wrap">
        <div className="shead">
          <h2>{t("title")}</h2>
          <p>{t("subtitle")}</p>
        </div>
        <div className="rail">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <article className="fcard rv" key={feature.key}>
                <div className="fcard-core">
                  <div className="fic">
                    <Icon size={22} weight="light" aria-hidden />
                  </div>
                  <h3>{t(`${feature.key}Title`)}</h3>
                  <p>{t(`${feature.key}Body`)}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

const communityCards = ["teams", "regionals", "arabic"] as const;
const pricingCards = ["free", "shared", "byok"] as const;

export function CommunityPricingSection() {
  const tCommunity = useTranslations("Landing.community");
  const tPricing = useTranslations("Landing.pricing");

  return (
    <>
      <section className="sect" id="v7-community">
        <div className="wrap">
          <div className="shead">
            <h2>{tCommunity("title")}</h2>
            <p>{tCommunity("body")}</p>
          </div>
          <div className="trust-grid">
            {communityCards.map((key) => (
              <article className="trust-card rv" key={key}>
                <p className="tk">{tCommunity("kicker")}</p>
                <h3>{tCommunity(`${key}Title`)}</h3>
                <p>{tCommunity(`${key}Body`)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="sect pricing-sect" id="v7-pricing">
        <div className="wrap">
          <div className="shead">
            <h2>{tPricing("title")}</h2>
            <p>{tPricing("kicker")}</p>
          </div>
          <p className="pricing-lead">{tPricing("body")}</p>
          <div className="trust-grid">
            {pricingCards.map((key) => (
              <article className="trust-card rv" key={key}>
                <h3>{tPricing(`${key}Title`)}</h3>
                <p>{tPricing(`${key}Body`)}</p>
              </article>
            ))}
          </div>
          <div className="pricing-foot">
            <p>{tPricing("note")}</p>
            <Link className="btn btn-g" href="/help#pricing">
              {tPricing("link")}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

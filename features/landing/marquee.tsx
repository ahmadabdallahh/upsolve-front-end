"use client";

import { Fragment } from "react";
import { useTranslations } from "next-intl";

function TickerGroup({ topics }: { topics: string[] }) {
  return (
    <span>
      {topics.map((topic) => (
        <Fragment key={topic}>
          {topic} <i />
        </Fragment>
      ))}
    </span>
  );
}

export function Marquee() {
  const t = useTranslations("Landing.marquee");
  const topics = t.raw("topics") as string[];

  return (
    <div className="marq">
      <div className="mtrack" aria-hidden="true">
        <TickerGroup topics={topics} />
        <TickerGroup topics={topics} />
        <TickerGroup topics={topics} />
      </div>
      <ul className="sr-only" aria-label={t("ariaLabel")}>
        {topics.map((topic) => (
          <li key={topic}>{topic}</li>
        ))}
      </ul>
    </div>
  );
}

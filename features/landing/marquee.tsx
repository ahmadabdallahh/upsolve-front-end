"use client";

import { Fragment, useState } from "react";
import { Pause, Play } from "@phosphor-icons/react";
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
  const [paused, setPaused] = useState(false);

  return (
    <div className="marq" data-paused={paused ? "true" : undefined}>
      <button
        type="button"
        onClick={() => setPaused((value) => !value)}
        aria-label={paused ? t("play") : t("pause")}
        aria-pressed={paused}
        className="absolute end-2 top-1/2 z-10 inline-flex min-h-control min-w-control -translate-y-1/2 items-center justify-center border border-[var(--line-2)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
      >
        {paused ? (
          <Play size={16} weight="light" aria-hidden />
        ) : (
          <Pause size={16} weight="light" aria-hidden />
        )}
      </button>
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

import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { StaticPageShell } from "@/components/static-page-shell";
import { SessionCtaLink } from "@/components/session-cta-link";
import { buttonStyles } from "@/components/ui/button-styles";
import { codeforcesHandleSchema } from "@/features/analysis/schemas";

export const instant = false;

const SAMPLE_HANDLE = "sample_coder";

function LtrToken({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      dir="ltr"
      data-bidi-token=""
      style={{ unicodeBidi: "isolate" }}
      className={`inline-block max-w-full align-baseline ${className ?? ""}`}
    >
      {children}
    </span>
  );
}

const MISSED_ITEMS = [
  {
    id: "190d",
    contest: "Educational Round 190 · D",
    titleKey: "missed.item1Title",
    tags: "dp, graphs",
    date: "2026-12-14",
    statusKey: "missed.attempted",
    priorityKey: "missed.priorityHigh",
  },
  {
    id: "988c",
    contest: "Codeforces Round 988 · C",
    titleKey: "missed.item2Title",
    tags: "greedy, implementation",
    date: "2026-12-07",
    statusKey: "missed.timedOut",
    priorityKey: "missed.priorityHigh",
  },
  {
    id: "985e",
    contest: "Codeforces Round 985 · E",
    titleKey: "missed.item3Title",
    tags: "trees, binary search",
    date: "2026-11-29",
    statusKey: "missed.skipped",
    priorityKey: "missed.priorityMedium",
  },
] as const;

const PLAN_ITEMS = [
  {
    origin: "CF 1900D",
    rating: "1800",
    tags: "dp",
    titleKey: "plan.problem1",
  },
  {
    origin: "CF 1850E",
    rating: "1700",
    tags: "graphs, bfs",
    titleKey: "plan.problem2",
  },
  {
    origin: "CF 1820C",
    rating: "1500",
    tags: "greedy",
    titleKey: "plan.problem3",
  },
  {
    origin: "CF 1880F",
    rating: "1900",
    tags: "trees, data structures",
    titleKey: "plan.problem4",
  },
  {
    origin: "CF 1760D",
    rating: "1400",
    tags: "math, number theory",
    titleKey: "plan.problem5",
  },
  {
    origin: "CF 1790E",
    rating: "1600",
    tags: "binary search",
    titleKey: "plan.problem6",
  },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("StaticPages.demo");
  return { title: t("eyebrow"), description: t("lead") };
}

export default async function DemoPage({
  searchParams,
}: {
  searchParams: Promise<{ handle?: string | string[] }>;
}) {
  const t = await getTranslations("StaticPages.demo");
  const tHeader = await getTranslations("LandingHeader");
  const params = await searchParams;
  const rawHandle = Array.isArray(params.handle) ? params.handle[0] : params.handle;
  const trimmedHandle = rawHandle?.trim() ?? "";
  const parsedHandle = trimmedHandle ? codeforcesHandleSchema.safeParse(trimmedHandle) : null;
  const visitorHandle = parsedHandle?.success ? parsedHandle.data : null;
  const invalidHandle = trimmedHandle.length > 0 && !parsedHandle?.success;

  const metricCards: { key: string; label: string; value: ReactNode; note: ReactNode }[] = [
    {
      key: "rating",
      label: t("rows.rating"),
      value: <LtrToken>1,842</LtrToken>,
      note: <LtrToken>+124</LtrToken>,
    },
    {
      key: "solveRate",
      label: t("rows.solveRate"),
      value: <LtrToken>68%</LtrToken>,
      note: <LtrToken>+6pp</LtrToken>,
    },
    {
      key: "topGap",
      label: t("rows.topGap"),
      value: <LtrToken>dp</LtrToken>,
      note: <LtrToken>41%</LtrToken>,
    },
    {
      key: "weeklyPlan",
      label: t("rows.weeklyPlan"),
      value: (
        <>
          <LtrToken>{t("weeklyPlanRange")}</LtrToken> <span>{t("weeklyPlanUnit")}</span>
        </>
      ),
      note: t("weekNote"),
    },
  ];

  const coachingSections: {
    key: string;
    title: string;
    metricLabel: string;
    metric: ReactNode;
    body: string;
  }[] = [
    {
      key: "performance",
      title: t("coaching.performanceTitle"),
      metricLabel: t("coaching.performanceValueLabel"),
      metric: (
        <>
          <LtrToken>1,842</LtrToken>
          {" · "}
          <LtrToken>+124</LtrToken>
        </>
      ),
      body: t("coaching.performanceBody"),
    },
    {
      key: "topics",
      title: t("coaching.topicsTitle"),
      metricLabel: t("coaching.topicsValueLabel"),
      metric: (
        <>
          <LtrToken>dp</LtrToken>
          {" · "}
          <LtrToken>41%</LtrToken>
        </>
      ),
      body: t("coaching.topicsBody"),
    },
    {
      key: "difficulty",
      title: t("coaching.difficultyTitle"),
      metricLabel: t("coaching.difficultyValueLabel"),
      metric: <LtrToken>1200–1400</LtrToken>,
      body: t("coaching.difficultyBody"),
    },
    {
      key: "consistency",
      title: t("coaching.consistencyTitle"),
      metricLabel: t("coaching.consistencyValueLabel"),
      metric: <LtrToken>12 / 16</LtrToken>,
      body: t("coaching.consistencyBody"),
    },
    {
      key: "recommendations",
      title: t("coaching.recommendationsTitle"),
      metricLabel: t("coaching.recommendationsValueLabel"),
      metric: <LtrToken>3</LtrToken>,
      body: t("coaching.recommendationsBody"),
    },
  ];

  return (
    <StaticPageShell eyebrow={t("eyebrow")} title={t("title")}>
      <p className="border border-[var(--accent)] bg-[var(--surface-2)] p-3 font-mono text-label uppercase tracking-label text-[var(--accent)]">
        {t("sampleBadge")}
      </p>
      <p>{t("lead")}</p>
      {invalidHandle ? (
        <p
          data-testid="demo-invalid-handle"
          className="border border-[var(--warn)] bg-[var(--surface)] p-3 text-sm leading-6"
        >
          {t("invalidHandleNote")}
        </p>
      ) : null}
      {visitorHandle ? (
        <p
          data-testid="demo-visitor-note"
          className="border border-[var(--line-2)] bg-[var(--surface)] p-3 text-sm leading-6"
        >
          {t("visitorNote", { handle: visitorHandle, sample: SAMPLE_HANDLE })}
        </p>
      ) : null}
      <p
        data-testid="demo-handle"
        className="font-mono text-label uppercase tracking-label text-[var(--accent)]"
      >
        {`${t("handleLabel")}: ${SAMPLE_HANDLE}`}
      </p>
      <div className="grid min-w-0 gap-3 border border-[var(--line-2)] bg-[var(--surface)] p-5 sm:grid-cols-2">
        {metricCards.map((card) => (
          <div key={card.key} className="grid min-w-0 gap-1 border border-[var(--line)] p-4">
            <span className="font-mono text-label uppercase tracking-label text-[var(--muted)]">
              {card.label}
            </span>
            <strong className="break-words text-2xl font-extrabold text-[var(--text)]">
              {card.value}
            </strong>
            <span className="font-mono text-label text-[var(--accent)]">{card.note}</span>
          </div>
        ))}
      </div>

      <section data-testid="demo-coaching-sections" className="grid min-w-0 gap-3">
        <h2>{t("coachingTitle")}</h2>
        <p>{t("coachingLead")}</p>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          {coachingSections.map((section) => (
            <article
              key={section.key}
              data-testid="demo-coaching-card"
              className="grid min-w-0 gap-2 border border-[var(--line)] bg-[var(--surface)] p-4"
            >
              <h3 className="text-base font-extrabold uppercase text-[var(--text)]">
                {section.title}
              </h3>
              <span className="font-mono text-label uppercase tracking-label text-[var(--muted)]">
                {section.metricLabel}
              </span>
              <strong className="break-words text-xl font-extrabold text-[var(--text)]">
                {section.metric}
              </strong>
              <p className="text-sm leading-6">{section.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section data-testid="demo-missed-section" className="grid min-w-0 gap-3">
        <h2>{t("missedTitle")}</h2>
        <p>{t("missedLead")}</p>
        <div className="grid min-w-0 gap-3">
          {MISSED_ITEMS.map((item) => (
            <article
              key={item.id}
              data-testid="demo-missed-item"
              className="grid min-w-0 gap-3 border border-[var(--line)] bg-[var(--surface)] p-4 sm:grid-cols-[minmax(0,1fr)_auto]"
            >
              <div className="grid min-w-0 gap-2">
                <LtrToken className="font-mono text-label text-[var(--accent)]">
                  {item.contest}
                </LtrToken>
                <p className="font-semibold text-[var(--text)]">{t(item.titleKey)}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-label text-[var(--muted)]">
                  <span>
                    {t("missedWeakTags")}: <LtrToken>{item.tags}</LtrToken>
                  </span>
                  <span>
                    {t("missedDate")}: <LtrToken>{item.date}</LtrToken>
                  </span>
                </div>
              </div>
              <div className="grid gap-1 font-mono text-label uppercase tracking-label text-[var(--muted)] sm:text-end">
                <span>{t(item.statusKey)}</span>
                <span className="text-[var(--accent)]">{t(item.priorityKey)}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section data-testid="demo-weekly-plan" className="grid min-w-0 gap-3">
        <h2>{t("planTitle")}</h2>
        <p>{t("planLead")}</p>
        <p className="font-mono text-label uppercase tracking-label text-[var(--accent)]">
          <LtrToken>{t("weeklyPlanRange")}</LtrToken> {t("planRangeSuffix")}
        </p>
        <p className="text-sm">{t("planSampleNote")}</p>
        <ol className="grid min-w-0 gap-2">
          {PLAN_ITEMS.map((item, index) => (
            <li
              key={item.origin}
              data-testid="demo-plan-item"
              className="grid min-w-0 gap-2 border border-[var(--line)] bg-[var(--surface)] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-3">
                  <LtrToken className="font-mono text-label text-[var(--accent)]">
                    {String(index + 1).padStart(2, "0")}
                  </LtrToken>
                  <span className="min-w-0 break-words font-semibold text-[var(--text)]">
                    {t(item.titleKey)}
                  </span>
                </div>
                <span className="font-mono text-label uppercase tracking-label text-[var(--muted)]">
                  {t("planRating")}:{" "}
                  <LtrToken className="text-[var(--text-2)]">{item.rating}</LtrToken>
                </span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-label text-[var(--muted)]">
                <span>
                  {t("planOrigin")}:{" "}
                  <LtrToken className="text-[var(--text-2)]">{item.origin}</LtrToken>
                </span>
                <span>
                  {t("planWeakTags")}:{" "}
                  <LtrToken className="text-[var(--accent)]">{item.tags}</LtrToken>
                </span>
              </div>
            </li>
          ))}
        </ol>
        <p className="text-xs leading-5 text-[var(--muted)]">{t("planFootnote")}</p>
      </section>

      <h2>{t("loopTitle")}</h2>
      <p>
        {t("loopBodyPrefix")} <LtrToken>{t("weeklyPlanRange")}</LtrToken> {t("loopBodySuffix")}
      </p>
      <div className="flex flex-wrap gap-3">
        <SessionCtaLink guestLabel={t("cta")} signedInLabel={tHeader("openDashboard")} />
        <Link href="/" className={buttonStyles({ variant: "secondary" })}>
          {t("back")}
        </Link>
      </div>
    </StaticPageShell>
  );
}

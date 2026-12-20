import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { StaticPageShell } from "@/components/static-page-shell";
import { buttonStyles } from "@/components/ui/button-styles";

const SAMPLE_HANDLE = "sample_coder";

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
  const params = await searchParams;
  const rawHandle = Array.isArray(params.handle) ? params.handle[0] : params.handle;
  const visitorHandle = rawHandle?.trim().slice(0, 24) || null;
  const rows: [string, string, string][] = [
    ["rating", "1,842", "+124"],
    ["solveRate", "68%", "+6pp"],
    ["topGap", "dp", "41%"],
    ["weeklyPlan", t("weeklyPlanValue"), t("weekNote")],
  ];
  return (
    <StaticPageShell eyebrow={t("eyebrow")} title={t("title")}>
      <p className="border border-[var(--accent)] bg-[var(--surface-2)] p-3 font-mono text-label uppercase tracking-label text-[var(--accent)]">
        {t("sampleBadge")}
      </p>
      <p>{t("lead")}</p>
      {visitorHandle ? (
        <p className="border border-[var(--line-2)] bg-[var(--surface)] p-3 text-sm leading-6">
          {t("visitorNote", { handle: visitorHandle, sample: SAMPLE_HANDLE })}
        </p>
      ) : null}
      <p className="font-mono text-label uppercase tracking-label text-[var(--accent)]">
        {t("handleLabel")}: {SAMPLE_HANDLE}
      </p>
      <div className="grid gap-3 border border-[var(--line-2)] bg-[var(--surface)] p-5 sm:grid-cols-2">
        {rows.map(([key, value, note]) => (
          <div key={key} className="grid gap-1 border border-[var(--line)] p-4">
            <span className="font-mono text-label uppercase tracking-label text-[var(--muted)]">
              {t(`rows.${key}`)}
            </span>
            <strong dir="ltr" className="text-2xl font-extrabold text-[var(--text)]">
              {value}
            </strong>
            <span dir="ltr" className="font-mono text-label text-[var(--accent)]">
              {note}
            </span>
          </div>
        ))}
      </div>
      <h2>{t("loopTitle")}</h2>
      <p>{t("loopBody")}</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/signup" className={buttonStyles({})}>
          {t("cta")}
        </Link>
        <Link href="/" className={buttonStyles({ variant: "secondary" })}>
          {t("back")}
        </Link>
      </div>
    </StaticPageShell>
  );
}

"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/state-panel";
import { FormSection } from "@/features/account-settings/components/fields";
import { avatarSrc, safeExternalUrl } from "@/features/account-settings/helpers";
import type { PublicProfile } from "@/lib/api/contracts";
import { errorMessage } from "@/lib/utils";
import { useMyCoachesQuery } from "../hooks";
import { useSessionExpiredRedirect } from "@/features/auth/hooks";

const LINK_LABEL_KEYS: Record<
  string,
  "linkWebsite" | "linkGithub" | "linkLinkedin" | "linkTwitter" | "linkCodeforces"
> = {
  website: "linkWebsite",
  github: "linkGithub",
  linkedin: "linkLinkedin",
  twitter: "linkTwitter",
  codeforces: "linkCodeforces",
};

function CoachCard({ coach }: { coach: PublicProfile }) {
  const t = useTranslations("Settings.coaches");
  const tProfile = useTranslations("Settings.profile");
  const links = Object.entries(coach.links ?? {}).flatMap(([label, value]) => {
    const href = safeExternalUrl(value);
    return href ? [[label, href] as const] : [];
  });
  const src = avatarSrc(coach.avatarUrl);
  return (
    <li className="grid gap-3 border border-[var(--line)] bg-[var(--surface-2)] p-4">
      <div className="flex flex-wrap items-start gap-3">
        {src ? (
          <Image
            src={src}
            alt=""
            width={48}
            height={48}
            unoptimized
            className="size-12 border border-[var(--line-2)] object-cover"
          />
        ) : (
          <div className="grid size-12 place-items-center border border-dashed border-[var(--line-2)] font-mono text-label-strong uppercase text-[var(--muted)]">
            {t("coachBadge")}
          </div>
        )}
        <div className="grid min-w-0 gap-1">
          <h3 className="text-base font-bold leading-tight">
            {coach.displayName || coach.username}
          </h3>
          <p
            className="font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--text-2)]"
            dir="ltr"
          >
            @{coach.username}
          </p>
          {coach.codeforcesHandle ? (
            <p className="font-mono text-label-strong text-[var(--text-2)]">
              {t("codeforces")}: <span dir="ltr">{coach.codeforcesHandle}</span>
            </p>
          ) : null}
        </div>
      </div>
      {coach.bio ? <p className="text-sm leading-6 text-[var(--text-2)]">{coach.bio}</p> : null}
      {links.length > 0 ? (
        <ul className="flex flex-wrap gap-2" role="list">
          {links.map(([label, href]) => (
            <li key={label}>
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-control items-center border border-[var(--line-2)] px-2 py-1 font-mono text-label-strong uppercase tracking-[0.08em] text-[var(--text-2)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                {LINK_LABEL_KEYS[label] ? tProfile(LINK_LABEL_KEYS[label]) : label}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function CoachesSection() {
  const t = useTranslations("Settings.coaches");
  const { data, isPending, isError, error, refetch, isFetching } = useMyCoachesQuery();
  const sessionExpired = useSessionExpiredRedirect(isError ? error : null);
  const coaches = data?.coaches ?? [];

  return (
    <FormSection title={t("title")} description={t("description")}>
      {isPending || (isError && sessionExpired) ? (
        <PageSkeleton label={t("loading")} embedded />
      ) : isError ? (
        <ErrorState
          headingLevel={3}
          title={t("loadError")}
          description={errorMessage(error, t("loadErrorDescription"))}
          onRetry={() => void refetch()}
          pending={isFetching}
        />
      ) : coaches.length === 0 ? (
        <EmptyState headingLevel={3} title={t("emptyTitle")} description={t("emptyDescription")} />
      ) : (
        <ul className="grid gap-3" role="list">
          {coaches.map((coach) => (
            <CoachCard key={coach.id} coach={coach} />
          ))}
        </ul>
      )}
    </FormSection>
  );
}

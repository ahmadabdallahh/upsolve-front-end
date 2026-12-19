"use client";

import { useTranslations } from "next-intl";
import type {
  ContestProblemStatus,
  ContestWindowSource,
  MissedOpportunityPriority,
} from "@/lib/api/contracts";
import { cn } from "@/lib/utils";

const WINDOW_KEY: Record<ContestWindowSource, "windowContestMetadata" | "windowRatingCutoff"> = {
  contest_metadata: "windowContestMetadata",
  rating_update_cutoff: "windowRatingCutoff",
};

const STATUS_KEY: Record<
  ContestProblemStatus,
  "statusSolvedInContest" | "statusUpsolved" | "statusUnsolved"
> = {
  solved_in_contest: "statusSolvedInContest",
  upsolved: "statusUpsolved",
  unsolved: "statusUnsolved",
};

const PRIORITY_KEY: Record<MissedOpportunityPriority, "priorityHigh" | "priorityMedium"> = {
  high: "priorityHigh",
  medium: "priorityMedium",
};

const badgeClass =
  "inline-flex border px-2 py-0.5 font-mono text-label-strong font-semibold uppercase tracking-[0.08em]";

export function WindowSourceBadge({ source }: { source: ContestWindowSource }) {
  const t = useTranslations("Contests");
  return (
    <span
      className={cn(
        badgeClass,
        source === "contest_metadata"
          ? "border-[var(--ok)] text-[var(--ok)]"
          : "border-[var(--warn)] text-[var(--warn)]",
      )}
    >
      {t(WINDOW_KEY[source])}
    </span>
  );
}

export function ProblemStatusBadge({ status }: { status: ContestProblemStatus }) {
  const t = useTranslations("Contests");
  const tone =
    status === "solved_in_contest"
      ? "border-[var(--ok)] text-[var(--ok)]"
      : status === "upsolved"
        ? "border-[var(--warn)] text-[var(--warn)]"
        : "border-[var(--danger)] text-[var(--danger)]";
  return <span className={cn(badgeClass, tone)}>{t(STATUS_KEY[status])}</span>;
}

export function PriorityBadge({ priority }: { priority: MissedOpportunityPriority | null }) {
  const t = useTranslations("Contests");
  if (!priority) return <span className="text-[var(--muted)]">—</span>;
  return (
    <span
      className={cn(
        badgeClass,
        priority === "high"
          ? "border-[var(--danger)] text-[var(--danger)]"
          : "border-[var(--warn)] text-[var(--warn)]",
      )}
    >
      {t(PRIORITY_KEY[priority])}
    </span>
  );
}

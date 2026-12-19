"use client";

import { useTranslations } from "next-intl";
import { Info, WarningCircle } from "@phosphor-icons/react";
import { Button } from "./button";

export function EmptyState({
  title,
  description,
  action,
  headingLevel = 2,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 3 ? "h3" : "h2";
  return (
    <div className="grid justify-items-start gap-3 border border-[var(--line)] bg-[var(--surface)] p-8">
      <Info size={24} weight="light" className="text-[var(--accent)]" aria-hidden />
      <div role="status" className="grid justify-items-start gap-3">
        <Heading className="text-xl font-bold">{title}</Heading>
        <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function ErrorState({
  title,
  description,
  onRetry,
  retryLabel,
  pending = false,
  headingLevel = 2,
}: {
  title?: string;
  description: string;
  onRetry?: () => void;
  retryLabel?: string;
  pending?: boolean;
  headingLevel?: 2 | 3;
}) {
  const t = useTranslations("Common");
  const Heading = headingLevel === 3 ? "h3" : "h2";

  return (
    <div className="grid justify-items-start gap-3 border border-[var(--danger)] bg-[var(--surface)] p-6">
      <WarningCircle size={24} weight="light" className="text-[var(--danger)]" aria-hidden />
      <div role="alert" className="grid justify-items-start gap-3">
        <Heading className="text-xl font-bold">{title ?? t("couldNotLoadSection")}</Heading>
        <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">{description}</p>
      </div>
      {onRetry ? (
        <Button
          variant="secondary"
          onClick={onRetry}
          pending={pending}
          pendingLabel={t("retrying")}
        >
          {retryLabel ?? t("tryAgain")}
        </Button>
      ) : null}
    </div>
  );
}

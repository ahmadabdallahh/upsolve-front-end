"use client";

import { useTranslations } from "next-intl";
import { Info, WarningCircle } from "@phosphor-icons/react";
import { Button } from "./button";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="grid justify-items-start gap-3 border border-[var(--line)] bg-[var(--surface)] p-8" role="status">
      <Info size={24} weight="light" className="text-[var(--accent)]" aria-hidden />
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">{description}</p>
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
}: {
  title?: string;
  description: string;
  onRetry?: () => void;
  retryLabel?: string;
  pending?: boolean;
}) {
  const t = useTranslations("Common");

  return (
    <div className="grid justify-items-start gap-3 border border-[var(--danger)] bg-[var(--surface)] p-6" role="alert">
      <WarningCircle size={24} weight="light" className="text-[var(--danger)]" aria-hidden />
      <h2 className="text-xl font-bold">{title ?? t("couldNotLoadSection")}</h2>
      <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">{description}</p>
      {onRetry ? <Button variant="secondary" onClick={onRetry} pending={pending} pendingLabel={t("retrying")}>{retryLabel ?? t("tryAgain")}</Button> : null}
    </div>
  );
}

"use client";

import { useTranslations } from "next-intl";
import { ErrorState } from "@/components/ui/state-panel";
import { contestErrorCopy } from "../helpers";

export function ContestErrorState({
  error,
  onRetry,
  pending = false,
}: {
  error: unknown;
  onRetry: () => void;
  pending?: boolean;
}) {
  const t = useTranslations("Contests");
  const copy = contestErrorCopy(error);
  return (
    <ErrorState
      title={t(copy.titleKey)}
      description={t(copy.descriptionKey)}
      onRetry={onRetry}
      pending={pending}
    />
  );
}

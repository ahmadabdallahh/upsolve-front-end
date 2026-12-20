"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { EmptyState } from "@/components/ui/state-panel";
import { Button } from "@/components/ui/button";
import type { TrainingPlan, TrainingStats } from "@/lib/api/contracts";
import type { useUpdateTrainingItemMutation } from "../hooks";
import { itemUpdateError } from "./training-errors";
import { TrainingItemCard, type TrainingItemAction } from "./training-item-card";

type UpdateMutation = ReturnType<typeof useUpdateTrainingItemMutation>;

export function TrainingItems({
  plan,
  stats,
  updateItem,
  disabled = false,
  onRegenerate,
}: {
  plan: TrainingPlan;
  stats: TrainingStats;
  updateItem: UpdateMutation;
  disabled?: boolean;
  onRegenerate?: () => void;
}) {
  const t = useTranslations("Training");
  const [error, setError] = useState<string | null>(null);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);
  const skippedList = plan.items.filter((item) => item.status === "skipped");
  const skippedItems = skippedList.length || stats.skippedItems;
  const visibleItems = plan.items.filter((item) => item.status !== "skipped");
  const pendingVariables = updateItem.isPending ? updateItem.variables : undefined;

  function handleUpdate(itemId: string, status: TrainingItemAction) {
    setError(null);
    updateItem.mutate(
      { itemId, status },
      { onError: (cause) => setError(itemUpdateError(cause, t)) },
    );
  }

  function restoreAll() {
    for (const item of skippedList) handleUpdate(item.id, "pending");
  }

  return (
    <section aria-labelledby="training-items-heading" className="grid gap-4">
      <div className="grid gap-2 border-b border-[var(--line-2)] pb-4">
        <p className="eyebrow">{t("items.label")}</p>
        <h2
          id="training-items-heading"
          className="text-2xl font-extrabold uppercase leading-none tracking-[-0.03em] sm:text-3xl"
        >
          {t("items.title")}
        </h2>
        <p className="max-w-3xl text-sm leading-6 text-[var(--text-2)]">{t("items.description")}</p>
      </div>

      {error ? (
        <p
          role="alert"
          className="border border-[var(--danger)] bg-[var(--surface)] p-3 text-sm text-[var(--danger)]"
        >
          {error}
        </p>
      ) : null}

      {plan.items.length === 0 ? (
        <EmptyState
          headingLevel={3}
          title={t("items.emptyTitle")}
          description={t("items.emptyDescription")}
        />
      ) : visibleItems.length === 0 && skippedItems > 0 ? (
        <div className="grid gap-3">
          <EmptyState
            headingLevel={3}
            title={t("items.allSkippedTitle")}
            description={t("items.allSkippedDescription")}
            action={
              <div className="flex flex-wrap gap-2">
                <Button compact onClick={restoreAll} disabled={disabled}>
                  {t("items.restoreAll")}
                </Button>
                {onRegenerate ? (
                  confirmRegenerate ? (
                    <>
                      <Button
                        compact
                        variant="danger"
                        onClick={() => {
                          setConfirmRegenerate(false);
                          onRegenerate();
                        }}
                        disabled={disabled}
                      >
                        {t("header.confirmRegenerate")}
                      </Button>
                      <Button
                        compact
                        variant="ghost"
                        onClick={() => setConfirmRegenerate(false)}
                        disabled={disabled}
                      >
                        {t("header.cancel")}
                      </Button>
                    </>
                  ) : (
                    <Button
                      compact
                      variant="secondary"
                      onClick={() => setConfirmRegenerate(true)}
                      disabled={disabled}
                    >
                      {t("items.regenerate")}
                    </Button>
                  )
                ) : null}
              </div>
            }
          />
        </div>
      ) : (
        <ul aria-label={t("items.title")} className="grid min-w-0 gap-4">
          {visibleItems.map((item) => (
            <TrainingItemCard
              key={item.id}
              item={item}
              pendingStatus={
                pendingVariables && pendingVariables.itemId === item.id
                  ? pendingVariables.status
                  : null
              }
              onUpdate={handleUpdate}
              disabled={disabled}
            />
          ))}
        </ul>
      )}

      {skippedList.length > 0 && !(visibleItems.length === 0 && skippedItems > 0) ? (
        <details className="border border-[var(--line)] bg-[var(--surface)] p-4">
          <summary className="cursor-pointer font-mono text-label-strong font-semibold uppercase tracking-label text-[var(--text-2)]">
            {t("items.skippedSection", { count: skippedList.length })}
          </summary>
          <ul className="mt-4 grid gap-3">
            {skippedList.map((item) => (
              <TrainingItemCard
                key={item.id}
                item={item}
                pendingStatus={
                  pendingVariables && pendingVariables.itemId === item.id
                    ? pendingVariables.status
                    : null
                }
                onUpdate={handleUpdate}
                disabled={disabled}
              />
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}

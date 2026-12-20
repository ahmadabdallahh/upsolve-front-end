"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useCallback, type ReactNode } from "react";
import { TextField } from "@/components/ui/text-field";
import { StepUpProvider, useAdminStepUp } from "./step-up-provider";

/** Coach reads require step-up; keep the password entry inside the provider lifetime. */
export function PrivilegedStepUpGate({ children }: { children: ReactNode }) {
  return (
    <StepUpProvider>
      <GateInner>{children}</GateInner>
    </StepUpProvider>
  );
}

function GateInner({ children }: { children: ReactNode }) {
  const t = useTranslations("Rbac");
  const queryClient = useQueryClient();
  const { password, setPassword } = useAdminStepUp();
  const applyStepUp = useCallback(() => {
    if (!password) return;
    void queryClient.invalidateQueries();
  }, [password, queryClient]);

  return (
    <>
      <div className="mx-auto w-full max-w-6xl px-5 pt-8 sm:px-8">
        <div className="max-w-md">
          <TextField
            id="coach-step-up-password"
            label={t("stepUpLabel")}
            type="password"
            dir="ltr"
            autoComplete="current-password"
            description={t("stepUpHint")}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            onBlur={applyStepUp}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
          />
        </div>
      </div>
      {children}
    </>
  );
}

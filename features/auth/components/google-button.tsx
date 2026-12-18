"use client";

import { GoogleLogo } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { googleLoginUrl } from "../api";

export function GoogleButton({ disabled = false }: { disabled?: boolean }) {
  const t = useTranslations("AuthExtra.google");
  const [redirecting, setRedirecting] = useState(false);

  function handleClick() {
    try {
      setRedirecting(true);
      window.location.assign(googleLoginUrl());
    } catch {
      setRedirecting(false);
      toast.error(t("linkError"));
    }
  }

  return (
    <>
      <div className="flex items-center gap-3" aria-hidden>
        <span className="h-px flex-1 bg-[var(--line)]" />
        <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">
          {t("or")}
        </span>
        <span className="h-px flex-1 bg-[var(--line)]" />
      </div>
      <Button
        type="button"
        variant="secondary"
        className="w-full"
        aria-label={t("continueWithGoogleAria")}
        pending={redirecting}
        disabled={disabled}
        onClick={handleClick}
      >
        {!redirecting ? <GoogleLogo size={16} weight="light" aria-hidden /> : null}
        {t("continueWithGoogle")}
      </Button>
    </>
  );
}

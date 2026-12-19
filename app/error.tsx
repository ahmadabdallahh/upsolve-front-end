"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { WarningCircle } from "@phosphor-icons/react";
import { Button, buttonStyles } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("ErrorPage");
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main-content" className="mx-auto grid w-full max-w-3xl gap-6 px-5 py-16 sm:px-8">
      <div
        role="alert"
        className="grid justify-items-start gap-4 border border-[var(--line-2)] bg-[var(--surface)] p-8"
      >
        <WarningCircle size={30} weight="light" className="text-[var(--danger)]" aria-hidden />
        <p className="eyebrow">{t("eyebrow")}</p>
        <h1 className="text-3xl font-extrabold uppercase leading-none tracking-[-0.04em] sm:text-4xl">
          {t("title")}
        </h1>
        <p className="max-w-xl text-sm leading-6 text-[var(--text-2)]">{t("description")}</p>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => reset()}>{t("retry")}</Button>
          <Link href="/dashboard" className={buttonStyles({ variant: "secondary" })}>
            {t("dashboard")}
          </Link>
          <Link href="/" className={buttonStyles({ variant: "ghost" })}>
            {t("home")}
          </Link>
        </div>
      </div>
    </main>
  );
}

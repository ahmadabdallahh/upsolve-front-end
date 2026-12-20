"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button, buttonStyles } from "@/components/ui/button";
import { useSessionQuery } from "@/features/auth/hooks";
import { ApiError } from "@/lib/api/client";
import { currentPathWithSearch, loginPath } from "@/lib/return-to";
import { downloadBlob } from "@/features/rbac/helpers";
import { errorMessage } from "@/lib/utils";
import { fetchAnalysisExport, type ReportExportFormat } from "../api";
import { ShareReport } from "./share-report";

const FORMATS: {
  format: ReportExportFormat;
  labelKey: "markdown" | "csv" | "pdf";
  extension: string;
}[] = [
  { format: "markdown", labelKey: "markdown", extension: "md" },
  { format: "csv", labelKey: "csv", extension: "csv" },
  { format: "pdf", labelKey: "pdf", extension: "pdf" },
];

export function ReportActions({ analysisId }: { analysisId: string }) {
  const t = useTranslations("ReportExtra.export");
  const tOwner = useTranslations("ReportExtra.ownerActions");
  const router = useRouter();
  const { refetch: refetchSession } = useSessionQuery();
  const [exporting, setExporting] = useState<ReportExportFormat | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function handleExport(format: ReportExportFormat, extension: string) {
    setExporting(format);
    setMessage(null);
    try {
      const blob = await fetchAnalysisExport(analysisId, format);
      downloadBlob(blob, `analysis-${analysisId}.${extension}`);
      setMessage({ kind: "ok", text: t("exported") });
    } catch (cause) {
      const text = errorMessage(cause, t("error"));
      setMessage({ kind: "error", text });
      if (cause instanceof ApiError && cause.status === 401) {
        void refetchSession();
        router.replace(loginPath(currentPathWithSearch(), "expired"));
      }
    } finally {
      setExporting(null);
    }
  }

  return (
    <section aria-label={tOwner("label")} className="grid gap-3 pb-2">
      <div className="flex flex-wrap items-center gap-2">
        {FORMATS.map((item) => (
          <Button
            key={item.format}
            compact
            variant="secondary"
            disabled={exporting !== null}
            pending={exporting === item.format}
            pendingLabel={t("exporting")}
            onClick={() => void handleExport(item.format, item.extension)}
          >
            {t(item.labelKey)}
          </Button>
        ))}
        <ShareReport key={analysisId} analysisId={analysisId} />
        <Link href="/training" className={buttonStyles({ compact: true })}>
          {tOwner("openTraining")}
        </Link>
      </div>
      {message ? (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          className={
            message.kind === "error"
              ? "text-xs text-[var(--danger)]"
              : "text-xs text-[var(--text-2)]"
          }
        >
          {message.text}
        </p>
      ) : null}
    </section>
  );
}

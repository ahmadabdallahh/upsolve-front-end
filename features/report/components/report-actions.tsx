"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { downloadBlob } from "@/features/rbac/helpers";
import { errorMessage } from "@/lib/utils";
import { fetchAnalysisExport, type ReportExportFormat } from "../api";
import { ShareReport } from "./share-report";

const FORMATS: { format: ReportExportFormat; labelKey: "markdown" | "csv" | "pdf"; extension: string }[] = [
  { format: "markdown", labelKey: "markdown", extension: "md" },
  { format: "csv", labelKey: "csv", extension: "csv" },
  { format: "pdf", labelKey: "pdf", extension: "pdf" },
];

export function ReportActions({ analysisId }: { analysisId: string }) {
  const t = useTranslations("ReportExtra.export");
  const tOwner = useTranslations("ReportExtra.ownerActions");
  const [exporting, setExporting] = useState<ReportExportFormat | null>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function handleExport(format: ReportExportFormat, extension: string) {
    setExporting(format);
    setMessage(null);
    try {
      const blob = await fetchAnalysisExport(analysisId, format);
      downloadBlob(blob, `analysis-${analysisId}.${extension}`);
      setMessage({ kind: "ok", text: t("exported") });
      toast.success(t("exported"));
    } catch (cause) {
      const text = errorMessage(cause, t("error"));
      setMessage({ kind: "error", text });
      toast.error(text);
    } finally {
      setExporting(null);
    }
  }

  return (
    <section
      aria-label={tOwner("label")}
      className="mx-auto grid w-full max-w-7xl gap-3 px-5 pt-8 sm:px-8"
    >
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
        <ShareReport analysisId={analysisId} />
      </div>
      {message ? (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          className={message.kind === "error" ? "text-xs text-[var(--danger)]" : "text-xs text-[var(--text-2)]"}
        >
          {message.text}
        </p>
      ) : null}
    </section>
  );
}

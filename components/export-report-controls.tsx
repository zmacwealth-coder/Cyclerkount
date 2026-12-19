"use client";

import { useState } from "react";
import { FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import type { ReportRange } from "@/lib/reports";
import { cn } from "@/lib/utils";

export function ExportReportControls({
  range,
  className,
}: {
  range: ReportRange;
  className?: string;
}) {
  const [loadingFormat, setLoadingFormat] = useState<"pdf" | "csv" | null>(
    null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleDownload = async (format: "pdf" | "csv") => {
    setErrorMsg(null);
    setLoadingFormat(format);

    try {
      const response = await fetch(`/api/reports/${format}?range=${range}`);
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        setErrorMsg(
          payload?.error ??
            `Unable to generate ${format.toUpperCase()} report.`
        );
        return;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `cyclerkount-report-${range}.${format}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      setErrorMsg(`Network error while downloading ${format.toUpperCase()}.`);
    } finally {
      setLoadingFormat(null);
    }
  };

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Export Report:
        </span>

        <button
          type="button"
          onClick={() => handleDownload("pdf")}
          disabled={loadingFormat !== null}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-muted)] disabled:opacity-60"
        >
          {loadingFormat === "pdf" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <FileText className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          )}
          Download PDF
        </button>

        <button
          type="button"
          onClick={() => handleDownload("csv")}
          disabled={loadingFormat !== null}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-muted)] disabled:opacity-60"
        >
          {loadingFormat === "csv" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          )}
          Download CSV
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300"
        >
          {errorMsg}
        </div>
      )}
    </div>
  );
}

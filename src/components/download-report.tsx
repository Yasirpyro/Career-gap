"use client";
import { useRef, useState } from "react";
import type { SavedReport } from "@/lib/reports/storage";
import { Button } from "./ui/button";

export function DownloadReport({
  getReport,
}: {
  getReport: () => SavedReport;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  async function download() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const report = getReport();
      const { createReportPdf } = await import("@/lib/reports/pdf");
      const blob = await createReportPdf(report);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        "CareerGap-" +
        (report.jobTitle.replace(/[^a-z0-9]+/gi, "-").slice(0, 70) ||
          "report") +
        ".pdf";
      document.body.append(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      setError(
        "The PDF could not be downloaded. Please retry or use Print report.",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      <Button
        variant="secondary"
        className="no-print"
        onClick={() => void download()}
        disabled={busy}
      >
        {busy ? "Preparing PDF…" : "Download PDF report"}
      </Button>
      <span
        className="no-print"
        role={error ? "alert" : "status"}
        aria-live="polite"
      >
        {error || (busy ? "Preparing your PDF locally." : "")}
      </span>
    </>
  );
}

"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  loadReports,
  deleteReports,
  REPORTS_UPDATED_EVENT,
  type SavedReport,
} from "@/lib/reports/storage";
import { EvidenceReview } from "./evidence-review";
import { Button } from "./ui/button";
import styles from "./screens.module.css";

export function SavedReports({ reportId }: { reportId?: string }) {
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  function reload() {
    try {
      setReports(loadReports());
      setError("");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Saved reports could not be opened. Please retry.",
      );
    } finally {
      setLoaded(true);
    }
  }
  useEffect(() => {
    const timeout = window.setTimeout(reload, 0);
    window.addEventListener(REPORTS_UPDATED_EVENT, reload);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener(REPORTS_UPDATED_EVENT, reload);
    };
  }, []);
  function removeReports() {
    if (
      !window.confirm(
        "Delete all saved reports from this browser? If you are signed in with sync enabled, account copies will also be deleted. This cannot be undone.",
      )
    )
      return;
    try {
      deleteReports();
      setReports([]);
      setError("");
      setMessage(
        "Saved reports deleted from this browser. Any enabled account copy will be removed.",
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Reports could not be deleted. Please retry.",
      );
    }
  }
  const report = reports.find((item) => item.id === reportId);
  return (
    <>
      <div className={`${styles.sectionTop} no-print`}>
        <div>
          <h1 className="page-heading">Your saved reports</h1>
          <p className="muted-copy">
            Saved on this browser and, when enabled, your account. Opening a
            report sends nothing to Gemini.
          </p>
        </div>
        {(reports.length > 0 || error) && (
          <Button variant="secondary" onClick={removeReports}>
            Delete saved reports
          </Button>
        )}
      </div>
      <p role="status" aria-live="polite" className="no-print">
        {!loaded ? "Loading saved reports" : message}
      </p>
      {error && (
        <div role="alert" className={`${styles.extractionError} no-print`}>
          <p>{error}</p>
          <Button variant="secondary" onClick={reload}>
            Retry loading reports
          </Button>
        </div>
      )}
      {loaded && !error && reportId && !report && (
        <p className="no-print">
          This saved report is unavailable.{" "}
          <Link href="/reports">View all saved reports</Link>.
        </p>
      )}
      {report ? (
        <>
          <div className={styles.savedReportHeading}>
            <h2>{report.jobTitle}</h2>
            <p>
              {report.company} · Saved{" "}
              {new Date(report.createdAt).toLocaleDateString()}
            </p>
            <Link href="/reports" className="no-print">
              All saved reports
            </Link>
          </div>
          <EvidenceReview
            key={report.id}
            initialReport={report}
            cvText={report.cvText}
            jobDescription={report.jobDescription}
            jobTitle={report.jobTitle}
            company={report.company}
            hoursPerDay={report.hoursPerDay}
            requirements={report.requirements}
          />
        </>
      ) : (
        loaded &&
        !error &&
        !reportId && (
          <>
            {reports.length === 0 ? (
              <div className={`surface ${styles.savedEmpty}`}>
                <h2>No saved reports yet</h2>
                <p>
                  Analyze your CV, then choose Save report to keep your evidence
                  and learning plan here.
                </p>
                <div className={styles.reportActions}>
                  <Button asChild>
                    <Link href="/analyze">Start with your CV</Link>
                  </Button>
                  <Button asChild variant="secondary">
                    <Link href="/report">View sample report</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <ul className={styles.savedList}>
                {reports.map((report) => (
                  <li key={report.id} className="surface">
                    <div>
                      <h2>{report.jobTitle}</h2>
                      <p className="muted-copy">
                        {report.company} ·{" "}
                        {new Date(report.createdAt).toLocaleDateString()}
                      </p>
                      <p>
                        {report.requirements.length} requirements ·{" "}
                        {report.roadmap.length
                          ? `${report.roadmap.filter((task) => task.completed).length} of ${report.roadmap.length} tasks completed`
                          : "No plan saved"}
                      </p>
                    </div>
                    <Button asChild variant="secondary">
                      <Link
                        href={`/reports?id=${encodeURIComponent(report.id)}`}
                      >
                        Open report
                      </Link>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )
      )}
    </>
  );
}

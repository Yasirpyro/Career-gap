"use client";

import { useEffect, useRef, useState } from "react";
import type { z } from "zod";
import Link from "next/link";
import { Check } from "lucide-react";
import type { Match, Requirement, RoadmapTask } from "@/lib/schemas";
import { matchOutputSchema, routeErrorSchema } from "@/lib/schemas/routes";
import { Button } from "./ui/button";
import { ReadinessDashboard } from "./readiness-dashboard";
import { saveReport, type SavedReport } from "@/lib/reports/storage";
import { DownloadReport } from "./download-report";
import { SaveProfileEvidence } from "./save-profile-evidence";
import { PrintReport } from "./print-report";
import { ThinkingStatus } from "./thinking-status";
import styles from "./screens.module.css";

type MatchOutput = z.infer<typeof matchOutputSchema>;
type ReviewState =
  | { stage: "idle" | "loading" }
  | { stage: "error"; message: string }
  | { stage: "success"; result: MatchOutput };
const statuses = ["matched", "weak", "missing", "unknown"] as const;
const statusLabel = (status: Match["status"]) =>
  status.charAt(0).toUpperCase() + status.slice(1);

export function EvidenceReview({
  planRevision = 0,
  initialReport,
  onDraftChange,
  jobDescription,
  jobTitle,
  company,
  hoursPerDay,
  cvText,
  requirements,
}: {
  planRevision?: number;
  initialReport?: SavedReport;
  onDraftChange?: (report: SavedReport) => void;
  jobDescription: string;
  jobTitle: string;
  company: string;
  hoursPerDay: number;
  cvText: string;
  requirements: Requirement[];
}) {
  const [review, setReview] = useState<ReviewState>(() =>
    initialReport
      ? {
          stage: "success",
          result: {
            matches: initialReport.matches,
            effortEstimates: initialReport.effortEstimates,
          },
        }
      : { stage: "idle" },
  );
  const [consentToAiProcessing, setConsentToAiProcessing] = useState(false);
  const [corrections, setCorrections] = useState<Record<string, Match>>(
    initialReport?.corrections ?? {},
  );
  const [announcement, setAnnouncement] = useState("");
  const reportId = useRef(initialReport?.id ?? crypto.randomUUID());
  const createdAt = useRef(
    initialReport?.createdAt ?? new Date().toISOString(),
  );
  const [saveError, setSaveError] = useState("");
  const [savedFingerprint, setSavedFingerprint] = useState("");
  const planKey = JSON.stringify({ hoursPerDay, corrections, planRevision });
  const [roadmapSnapshot, setRoadmapSnapshot] = useState<{
    key: string;
    tasks: RoadmapTask[];
  }>(() => ({ key: planKey, tasks: initialReport?.roadmap ?? [] }));
  const currentRoadmap =
    roadmapSnapshot.key === planKey ? roadmapSnapshot.tasks : [];
  const currentRoadmapKey = JSON.stringify(currentRoadmap);
  const reportFingerprint =
    review.stage === "success"
      ? JSON.stringify({
          cvText,
          jobDescription,
          jobTitle,
          company,
          hoursPerDay,
          requirements,
          matches: review.result.matches,
          effortEstimates: review.result.effortEstimates,
          corrections,
          roadmap: currentRoadmap,
        })
      : "";
  const isSaved = Boolean(
    reportFingerprint && savedFingerprint === reportFingerprint,
  );
  useEffect(() => {
    if (review.stage !== "success" || !onDraftChange) return;
    onDraftChange({
      id: reportId.current || "current-draft",
      createdAt: createdAt.current,
      cvText,
      jobDescription,
      jobTitle,
      company,
      hoursPerDay,
      requirements,
      matches: review.result.matches,
      effortEstimates: review.result.effortEstimates,
      corrections,
      roadmap: JSON.parse(currentRoadmapKey) as RoadmapTask[],
    });
  }, [
    review,
    corrections,
    currentRoadmapKey,
    onDraftChange,
    cvText,
    jobDescription,
    jobTitle,
    company,
    hoursPerDay,
    requirements,
  ]);
  function saveCurrentReport() {
    if (review.stage !== "success") return;
    try {
      const id = reportId.current || crypto.randomUUID();
      saveReport({
        id,
        createdAt: createdAt.current,
        cvText,
        jobDescription,
        jobTitle,
        company,
        hoursPerDay,
        requirements,
        matches: review.result.matches,
        effortEstimates: review.result.effortEstimates,
        corrections,
        roadmap: currentRoadmap,
      });
      reportId.current = id;
      setSavedFingerprint(reportFingerprint);
      setSaveError("");
      setAnnouncement("Report saved in this browser.");
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "Your report could not be saved. Please retry.",
      );
    }
  }
  const request = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      request.current?.abort();
      request.current = null;
    },
    [],
  );

  async function reviewEvidence() {
    if (request.current || !consentToAiProcessing) return;
    const controller = new AbortController();
    request.current = controller;
    setReview({ stage: "loading" });
    setRoadmapSnapshot({ key: "", tasks: [] });
    setCorrections({});
    setAnnouncement("");
    let timedOut = false;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 65000);
    try {
      const response = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cvText,
          requirements,
          consentToAiProcessing: true,
        }),
        signal: controller.signal,
      });
      const body: unknown = await response.json().catch(() => null);
      if (request.current !== controller) return;
      if (!response.ok) {
        const error = routeErrorSchema.safeParse(body);
        setReview({
          stage: "error",
          message: error.success
            ? error.data.message
            : "Evidence review is unavailable. Please retry or view the sample report.",
        });
        return;
      }
      const parsed = matchOutputSchema.safeParse(body);
      if (
        !parsed.success ||
        parsed.data.matches.length !== requirements.length ||
        requirements.some(
          (requirement) =>
            parsed.data.matches.filter(
              (match) => match.requirementId === requirement.id,
            ).length !== 1,
        )
      ) {
        setReview({
          stage: "error",
          message:
            "The response did not contain a valid assessment for every requirement. Please retry.",
        });
        return;
      }
      setReview({ stage: "success", result: parsed.data });
      setAnnouncement(
        `${parsed.data.matches.length} requirements reviewed against your CV.`,
      );
    } catch {
      if (request.current !== controller) return;
      setReview({
        stage: "error",
        message: timedOut
          ? "Evidence review took too long. Please retry or view the sample report."
          : "We couldn’t connect. Check your connection, then retry or view the sample report.",
      });
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) request.current = null;
    }
  }

  function correct(original: Match, status: Match["status"], name: string) {
    setRoadmapSnapshot({ key: "", tasks: [] });
    setCorrections((previous) => ({
      ...previous,
      [original.requirementId]: {
        ...original,
        status,
        source: "user-confirmed",
        evidence: null,
        evidenceRejected: false,
        explanation: "This is your assessment, not verified CV evidence.",
      },
    }));
    setAnnouncement(
      `${name} changed to ${statusLabel(status)}. This assessment is self-reported.`,
    );
  }

  function restore(requirementId: string, name: string) {
    setRoadmapSnapshot({ key: "", tasks: [] });
    setCorrections((previous) => {
      const next = { ...previous };
      delete next[requirementId];
      return next;
    });
    setAnnouncement(`Original CV assessment restored for ${name}.`);
  }

  return (
    <section className={styles.reportSection} aria-labelledby="review-title">
      <div className={styles.sectionTop}>
        <div>
          <h2 id="review-title">See what your CV proves</h2>
          <p className="muted-copy">
            Review each requirement against your CV, then correct any
            assessment.
          </p>
        </div>
        {review.stage !== "success" && (
          <Button
            disabled={review.stage === "loading" || !consentToAiProcessing}
            onClick={() => void reviewEvidence()}
          >
            {review.stage === "loading"
              ? "Reviewing CV evidence"
              : "Review CV evidence"}
          </Button>
        )}
      </div>
      {review.stage !== "success" && (
        <label className={styles.aiConsent}>
          <input
            type="checkbox"
            checked={consentToAiProcessing}
            onChange={(event) =>
              setConsentToAiProcessing(event.target.checked)
            }
            disabled={review.stage === "loading"}
          />
          <span>
            I agree to send my CV and job requirements to Google Gemini for
            evidence review. If Gemini fails, GapLoom may retry with Groq. Read
            the <Link href="/privacy">Privacy policy</Link>.
          </span>
        </label>
      )}
      <div role="status" aria-live="polite" className={styles.extractionStatus}>
        {review.stage === "loading" ? (
          <ThinkingStatus label="Reviewing CV evidence" state="solving" />
        ) : (
          announcement
        )}
      </div>
      {review.stage === "error" && (
        <div role="alert" className={styles.extractionError}>
          <h3>CV evidence couldn’t be reviewed</h3>
          <p>{review.message}</p>
          <div className={styles.extractionErrorActions}>
            <Button
              onClick={() => void reviewEvidence()}
              disabled={!consentToAiProcessing}
            >
              Retry evidence review
            </Button>
            <Button asChild variant="secondary">
              <Link href="/report">
                View sample report
              </Link>
            </Button>
          </div>
        </div>
      )}
      {review.stage === "success" && (
        <>
          <div className={styles.printHeading}>
            <h1>{jobTitle}</h1>
            <p>{company}</p>
          </div>
          <ReadinessDashboard
            actions={
              <>
                <div className={`no-print ${styles.reportActions}`}>
                  <Button
                    onClick={saveCurrentReport}
                    disabled={isSaved}
                    className={isSaved ? styles.saveConfirmed : undefined}
                  >
                    {isSaved && <Check size={16} aria-hidden="true" />}
                    {isSaved ? "Saved" : "Save report"}
                  </Button>
                  <PrintReport />
                  <DownloadReport
                    getReport={() => {
                      if (review.stage !== "success")
                        throw new Error("Assessment unavailable");
                      return {
                        id: reportId.current || "download",
                        createdAt: createdAt.current,
                        cvText,
                        jobDescription,
                        jobTitle,
                        company,
                        hoursPerDay,
                        requirements,
                        matches: review.result.matches,
                        effortEstimates: review.result.effortEstimates,
                        corrections,
                        roadmap: currentRoadmap,
                      };
                    }}
                  />
                  <Link href="/reports">Saved reports</Link>
                  <p>
                    Save a snapshot of your CV, assessments and plan in this
                    browser. Changes need another save.
                  </p>
                </div>
                {saveError && (
                  <p role="alert" className={styles.extractionError}>
                    {saveError}
                  </p>
                )}
                <SaveProfileEvidence
                  cvText={cvText}
                  jobTitle={jobTitle}
                  requirements={requirements}
                  matches={review.result.matches.map(
                    (match) => corrections[match.requirementId] ?? match,
                  )}
                />
              </>
            }
            jobTitle={jobTitle}
            initialRoadmap={currentRoadmap}
            onRoadmapChange={(tasks) =>
              setRoadmapSnapshot({ key: planKey, tasks })
            }
            hoursPerDay={hoursPerDay}
            requirements={requirements}
            matches={review.result.matches.map(
              (match) => corrections[match.requirementId] ?? match,
            )}
            onRetry={() => void reviewEvidence()}
            effortEstimates={review.result.effortEstimates}
          />
          <p className={styles.extractionScope}>
            Corrections are self-reported and update here without another AI
            request. Readiness and learning gaps update immediately.
          </p>
          <div
            id="evidence-assessments"
            className={`surface ${styles.reviewTable}`}
          >
            <div className={styles.reviewHeader} aria-hidden="true">
              <span>Requirement</span>
              <span>Assessment</span>
              <span>CV evidence</span>
              <span>Your correction</span>
            </div>
            {requirements.map((requirement) => {
              const original = review.result.matches.find(
                (match) => match.requirementId === requirement.id,
              )!;
              const match = corrections[requirement.id] ?? original;
              const selfReported = match.source === "user-confirmed";
              return (
                <article
                  key={requirement.id}
                  className={styles.reviewRow}
                  aria-label={`${requirement.name} evidence assessment`}
                >
                  <div>
                    <h3>{requirement.name}</h3>
                    <span className={styles.requirementCategory}>
                      {requirement.importance}
                      {requirement.mandatory ? " · eligibility" : ""}
                    </span>
                  </div>
                  <div>
                    <span className={`status-badge status-${match.status}`}>
                      {statusLabel(match.status)}
                    </span>
                    <span className={styles.reviewSource}>
                      {selfReported ? (
                        <span className="status-badge status-unknown">
                          self-reported
                        </span>
                      ) : (
                        "CV assessment"
                      )}
                    </span>
                  </div>
                  <div>
                    {!selfReported &&
                      !match.evidenceRejected &&
                      match.evidence && (
                        <blockquote className="evidence-quote">
                          “{match.evidence}”
                        </blockquote>
                      )}
                    {match.evidenceRejected && (
                      <p>Evidence could not be verified against your CV.</p>
                    )}
                    <p>{match.explanation}</p>
                  </div>
                  <div className={styles.reviewCorrection}>
                    <label htmlFor={`correction-${requirement.id}`}>
                      Your assessment for {requirement.name}
                    </label>
                    <select
                      id={`correction-${requirement.id}`}
                      className="text-field"
                      value={match.status}
                      onChange={(event) => {
                        const status = statuses.find(
                          (value) => value === event.target.value,
                        );
                        if (status) correct(original, status, requirement.name);
                      }}
                    >
                      {statuses.map((status) => (
                        <option value={status} key={status}>
                          {statusLabel(status)}
                        </option>
                      ))}
                    </select>
                    {selfReported && (
                      <button
                        type="button"
                        className={styles.restoreAssessment}
                        onClick={() =>
                          restore(requirement.id, requirement.name)
                        }
                      >
                        Restore original assessment
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

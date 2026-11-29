"use client";

import { useEffect, useRef, useState } from "react";
import type { z } from "zod";
import Link from "next/link";
import { ArrowUpRight, LoaderCircle } from "lucide-react";
import type { Match, Requirement } from "@/lib/schemas";
import { matchOutputSchema, routeErrorSchema } from "@/lib/schemas/routes";
import { Button } from "./ui/button";
import { ReadinessDashboard } from "./readiness-dashboard";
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
  hoursPerDay,
  cvText,
  requirements,
}: {
  hoursPerDay: number;
  cvText: string;
  requirements: Requirement[];
}) {
  const [review, setReview] = useState<ReviewState>({ stage: "idle" });
  const [corrections, setCorrections] = useState<Record<string, Match>>({});
  const [announcement, setAnnouncement] = useState("");
  const request = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      request.current?.abort();
      request.current = null;
    },
    [],
  );

  async function reviewEvidence() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setReview({ stage: "loading" });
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
        body: JSON.stringify({ cvText, requirements }),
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
            disabled={review.stage === "loading"}
            onClick={() => void reviewEvidence()}
          >
            {review.stage === "loading"
              ? "Reviewing CV evidence"
              : "Review CV evidence"}
            <ArrowUpRight size={16} />
          </Button>
        )}
      </div>
      <div role="status" aria-live="polite" className={styles.extractionStatus}>
        {review.stage === "loading" ? (
          <>
            <LoaderCircle
              size={16}
              className={styles.extractionSpinner}
              aria-hidden="true"
            />
            Reviewing CV evidence
          </>
        ) : (
          announcement
        )}
      </div>
      {review.stage === "error" && (
        <div role="alert" className={styles.extractionError}>
          <h3>CV evidence couldn’t be reviewed</h3>
          <p>{review.message}</p>
          <div className={styles.extractionErrorActions}>
            <Button onClick={() => void reviewEvidence()}>
              Retry evidence review
            </Button>
            <Button asChild variant="secondary">
              <Link href="/report">
                View sample report <ArrowUpRight size={16} />
              </Link>
            </Button>
          </div>
        </div>
      )}
      {review.stage === "success" && (
        <>
          <ReadinessDashboard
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
          <div className={`surface ${styles.reviewTable}`}>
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

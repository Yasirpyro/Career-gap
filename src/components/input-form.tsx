"use client";
import { JobLinkImport } from "./job-link-import";
import { PdfCvUpload } from "./pdf-cv-upload";

import { useCallback, useEffect, useRef, useState } from "react";
import { readDraft, writeDraft, DRAFT_KEY } from "@/lib/reports/draft";
import type { SavedReport } from "@/lib/reports/storage";
import type { z } from "zod";
import Link from "next/link";
import {
  ArrowUpRight,
  FileText,
  LoaderCircle,
  TriangleAlert,
} from "lucide-react";
import { inputSchema } from "@/lib/schemas";
import { extractOutputSchema, routeErrorSchema } from "@/lib/schemas/routes";
import { sample } from "./sample";
import { Button } from "./ui/button";
import { EvidenceReview } from "./evidence-review";
import styles from "./screens.module.css";

type Extraction = z.infer<typeof extractOutputSchema>;
type ExtractionError = z.infer<typeof routeErrorSchema>;
type ExtractionState =
  | { stage: "idle" | "loading" }
  | { stage: "success"; result: Extraction }
  | { stage: "error"; error: ExtractionError };

export function InputForm() {
  const [ready, setReady] = useState(false);
  const [draftError, setDraftError] = useState("");
  const [draftRestored, setDraftRestored] = useState(false);
  const [draftReport, setDraftReport] = useState<SavedReport | null>(null);
  const [resetVersion, setResetVersion] = useState(0);
  const [cvText, setCvText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [hoursPerDay, setHours] = useState(2);
  const [planRevision, setPlanRevision] = useState(0);
  const [extraction, setExtraction] = useState<ExtractionState>({
    stage: "idle",
  });
  const request = useRef<{ id: number; controller: AbortController } | null>(
    null,
  );
  const requestSequence = useRef(0);
  const valid = inputSchema.safeParse({
    cvText,
    jobDescription,
    hoursPerDay,
  }).success;
  const loading = extraction.stage === "loading";

  useEffect(() => {
    try {
      const draft = readDraft();
      if (draft) {
        // Restore browser storage after hydration, before enabling the form.
        /* eslint-disable react-hooks/set-state-in-effect */
        setCvText(draft.cvText);
        setJobDescription(draft.jobDescription);
        setHours(draft.hoursPerDay);
        setDraftReport(draft.report);
        setDraftRestored(true);
        if (draft.extraction)
          setExtraction({ stage: "success", result: draft.extraction });
      }
    } catch {
      setDraftError(
        "Your previous draft could not be restored. Start over to clear it.",
      );
    }
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      writeDraft({
        cvText,
        jobDescription,
        hoursPerDay,
        extraction: extraction.stage === "success" ? extraction.result : null,
        report: draftReport,
      });
    } catch {
      // Storage failure must not interrupt an analysis.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDraftError(
        "Browser storage is unavailable. Keep this page open or download your report.",
      );
    }
  }, [ready, cvText, jobDescription, hoursPerDay, extraction, draftReport]);
  const keepDraftReport = useCallback(
    (report: SavedReport) => setDraftReport(report),
    [],
  );

  function startOver() {
    if (
      !window.confirm(
        "Start over and clear your current analysis? Saved reports and PDF CVs will remain.",
      )
    )
      return;
    resetExtraction();
    setDraftRestored(false);
    setCvText("");
    setJobDescription("");
    setHours(2);
    setPlanRevision(0);
    setResetVersion((version) => version + 1);
    try {
      localStorage.removeItem(DRAFT_KEY);
      setDraftError("");
    } catch {
      setDraftError("The draft could not be cleared from browser storage.");
    }
  }

  useEffect(
    () => () => {
      request.current?.controller.abort();
      request.current = null;
    },
    [],
  );

  function resetExtraction() {
    setDraftReport(null);
    requestSequence.current += 1;
    request.current?.controller.abort();
    request.current = null;
    setExtraction({ stage: "idle" });
  }

  async function extractRequirements() {
    if (!valid || request.current) return;
    setDraftReport(null);
    const id = ++requestSequence.current;
    const controller = new AbortController();
    request.current = { id, controller };
    setExtraction({ stage: "loading" });
    let timedOut = false;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 65000);
    try {
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobDescription }),
        signal: controller.signal,
      });
      const body: unknown = await response.json().catch(() => null);
      if (request.current?.id !== id) return;
      if (!response.ok) {
        const parsedError = routeErrorSchema.safeParse(body);
        setExtraction({
          stage: "error",
          error: parsedError.success
            ? parsedError.data
            : {
                code:
                  response.status === 429
                    ? "RATE_LIMITED"
                    : "SERVICE_UNAVAILABLE",
                message:
                  response.status === 429
                    ? "Too many requests. Wait a moment, then retry."
                    : "We couldn’t extract requirements. Please retry or explore the sample report.",
              },
        });
        return;
      }
      const parsed = extractOutputSchema.safeParse(body);
      if (!parsed.success) {
        setExtraction({
          stage: "error",
          error: {
            code: "INVALID_OUTPUT",
            message:
              "The response did not contain valid job requirements. Please retry or explore the sample report.",
          },
        });
        return;
      }
      setExtraction({ stage: "success", result: parsed.data });
    } catch {
      if (request.current?.id !== id) return;
      setExtraction({
        stage: "error",
        error: timedOut
          ? {
              code: "TIMEOUT",
              message:
                "Extraction took too long. Please retry or explore the sample report.",
            }
          : {
              code: "SERVICE_UNAVAILABLE",
              message:
                "We couldn’t connect. Check your connection, then retry. The sample report does not need Gemini.",
            },
      });
    } finally {
      window.clearTimeout(timeout);
      if (request.current?.id === id) request.current = null;
    }
  }

  function tryExample() {
    resetExtraction();
    setCvText(sample.cvText);
    setJobDescription(sample.jobDescription);
    setHours(sample.hoursPerDay);
  }

  const fields = [
    {
      id: "cv",
      title: "Your CV",
      value: cvText,
      setter: setCvText,
      placeholder:
        "Paste your CV here. Include your education, projects, skills and experience.",
    },
    {
      id: "job",
      title: "Target Job",
      value: jobDescription,
      setter: setJobDescription,
      placeholder:
        "Paste the complete job description. Include required skills, qualifications and preferred experience.",
    },
  ];

  if (!ready) return <p role="status">Restoring your analysis…</p>;
  return (
    <>
      <div className={`${styles.analysisIntro} no-print`}>
        <div>
          <h1 className="page-heading">Check your fit</h1>
          <p className="muted-copy">
            Add your CV and the target job to see what your experience supports.
          </p>
        </div>
        <div className={styles.analysisTools}>
          <Button variant="secondary" onClick={tryExample}>
            Fill example <FileText size={16} />
          </Button>
          <Link href="/report" className={styles.textLink}>
            Try example report <ArrowUpRight size={16} />
          </Link>
          {(cvText || jobDescription || hoursPerDay !== 2 || draftError) && (
            <button
              type="button"
              className={styles.resetDraft}
              onClick={startOver}
            >
              Start over
            </button>
          )}
        </div>
      </div>
      {draftError && <p role="alert">{draftError}</p>}
      {draftRestored && !draftError && (
        <p className={styles.extractionScope} aria-live="polite">
          Your draft was restored from this browser. Continue where you left
          off, or choose Start over for a new analysis.
        </p>
      )}
      <form
        className="no-print"
        onSubmit={(event) => {
          event.preventDefault();
          void extractRequirements();
        }}
        aria-busy={loading}
      >
        <div className={styles.inputGrid}>
          {fields.map((field) => {
            const invalid =
              field.value.length > 0 &&
              (field.value.trim().length < (field.id === "cv" ? 200 : 1) ||
                field.value.length > 12000);
            return (
              <section
                className={`surface ${styles.inputPanel}`}
                key={field.id}
              >
                <div className={styles.inputHeading}>
                  <label className={styles.fieldLabel} htmlFor={field.id}>
                    {field.title}
                  </label>
                  {field.id === "cv" && (
                    <a href="#cv-pdf-options">Upload / reuse PDF</a>
                  )}
                  {field.id === "job" && (
                    <a href="#job-link-options">Import job link</a>
                  )}
                </div>
                <textarea
                  id={field.id}
                  className="text-field"
                  value={field.value}
                  onChange={(event) => {
                    resetExtraction();
                    field.setter(event.target.value);
                  }}
                  placeholder={field.placeholder}
                  maxLength={12000}
                  aria-describedby={`${field.id}-help`}
                  aria-invalid={invalid}
                  required
                  minLength={field.id === "cv" ? 200 : 1}
                />
                <div
                  id={`${field.id}-help`}
                  className={`${styles.fieldHelp} ${styles.extractionHelper} ${invalid ? styles.fieldError : ""}`}
                >
                  <span>
                    {invalid
                      ? field.id === "cv"
                        ? "Add at least 200 characters."
                        : "Add the job requirements."
                      : field.id === "cv"
                        ? "200–12,000 characters"
                        : "Up to 12,000 characters"}
                  </span>
                  <span className="numeric">
                    {field.value.length.toLocaleString()} / 12,000
                  </span>
                </div>
                {field.id === "cv" && (
                  <PdfCvUpload
                    key={resetVersion}
                    onUseText={(text) => {
                      resetExtraction();
                      setCvText(text);
                    }}
                  />
                )}
                {field.id === "job" && (
                  <JobLinkImport
                    key={resetVersion}
                    value={jobDescription}
                    onImport={(text) => {
                      resetExtraction();
                      setJobDescription(text);
                    }}
                  />
                )}
              </section>
            );
          })}
        </div>
        <p className={`${styles.privacy} ${styles.extractionHelper}`}>
          Your job description and CV evidence review use Google Gemini, with
          Groq as a fallback. Planning runs without AI. Saved reports stay in
          this browser. Only evidence you choose to save syncs to your account.
        </p>
        <div className={styles.formBottom}>
          <label className={styles.hoursLabel} htmlFor="hours">
            Daily learning time
            <select
              id="hours"
              className="text-field"
              value={hoursPerDay}
              onChange={(event) => {
                setHours(Number(event.target.value));
                setPlanRevision((previous) => previous + 1);
              }}
            >
              {[1, 2, 3, 4].map((hours) => (
                <option key={hours} value={hours}>
                  {hours} {hours === 1 ? "hour" : "hours"} per day
                </option>
              ))}
            </select>
          </label>
          <div className={styles.submitArea}>
            {!valid && (
              <p className={`muted-copy ${styles.extractionHelper}`}>
                Add your CV (at least 200 characters) and job requirements.
              </p>
            )}
            <Button disabled={!valid || loading} type="submit">
              {loading
                ? "Extracting job requirements"
                : "Extract job requirements"}
              {!loading && <ArrowUpRight size={17} />}
            </Button>
          </div>
        </div>
      </form>
      <div role="status" aria-live="polite" className={styles.extractionStatus}>
        {loading && (
          <>
            <LoaderCircle
              size={16}
              className={styles.extractionSpinner}
              aria-hidden="true"
            />
            Extracting job requirements
          </>
        )}
        {extraction.stage === "success" &&
          `${extraction.result.requirements.length} job requirements extracted.`}
      </div>
      {extraction.stage === "error" && (
        <div role="alert" className={styles.extractionError}>
          <div className={styles.extractionErrorHeading}>
            <TriangleAlert size={20} aria-hidden="true" />
            <h2>Requirements couldn’t be extracted</h2>
          </div>
          <p>{extraction.error.message}</p>
          <div className={styles.extractionErrorActions}>
            <Button
              onClick={() => void extractRequirements()}
              disabled={!valid}
            >
              Retry
            </Button>
            <Button variant="secondary" asChild>
              <Link href="/report">
                View sample report <ArrowUpRight size={16} />
              </Link>
            </Button>
          </div>
        </div>
      )}
      {extraction.stage === "success" && (
        <section
          className={`surface ${styles.extractionResults} no-print`}
          aria-labelledby="requirements-title"
        >
          <div className={`${styles.sectionTop} no-print`}>
            <div>
              <h2 id="requirements-title">Job requirements</h2>
              <p className="muted-copy">
                {extraction.result.jobTitle || "Target job"}
                {extraction.result.company
                  ? ` · ${extraction.result.company}`
                  : ""}
              </p>
            </div>
            <span className="muted-copy">
              {extraction.result.requirements.length} requirements
            </span>
          </div>
          <p className={styles.extractionScope}>
            These are job requirements only. They do not assess your CV or
            eligibility.
          </p>
          {(["required", "preferred"] as const).map((importance) => {
            const requirements = extraction.result.requirements.filter(
              (requirement) => requirement.importance === importance,
            );
            const label = importance === "required" ? "Required" : "Preferred";
            return (
              <div key={importance} className={styles.requirementGroup}>
                <h3>
                  {label} <span>({requirements.length})</span>
                </h3>
                {requirements.length === 0 ? (
                  <p className={styles.extractionEmpty}>
                    No {importance} requirements were identified in this job
                    description.
                  </p>
                ) : (
                  <ul className={styles.requirementList}>
                    {requirements.map((requirement) => (
                      <li key={requirement.id}>
                        <div>
                          <h4>{requirement.name}</h4>
                          <p>{requirement.description}</p>
                          <span className={styles.requirementCategory}>
                            {requirement.category}
                          </span>
                        </div>
                        <div className={styles.requirementBadges}>
                          <span className="status-badge status-unknown">
                            {label}
                          </span>
                          {requirement.mandatory && (
                            <span
                              className={`status-badge ${styles.eligibilityBadge}`}
                            >
                              Eligibility
                            </span>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </section>
      )}
      {extraction.stage === "success" && (
        <EvidenceReview
          key={resetVersion}
          initialReport={draftReport ?? undefined}
          onDraftChange={keepDraftReport}
          planRevision={planRevision}
          jobDescription={jobDescription}
          jobTitle={extraction.result.jobTitle || "Target job"}
          company={extraction.result.company || "Not specified"}
          hoursPerDay={hoursPerDay}
          cvText={cvText}
          requirements={extraction.result.requirements}
        />
      )}
    </>
  );
}

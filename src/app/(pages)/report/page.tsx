import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
} from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { sample, resources } from "@/components/sample";
import { ReadinessSummary } from "@/components/readiness-summary";
import { Button } from "@/components/ui/button";
import styles from "@/components/screens.module.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sample CV-to-job evidence report",
  description:
    "Explore a sample CV-to-job report with readiness coverage, evidence by requirement, priority gaps, and a 14-day improvement plan.",
  alternates: { canonical: "/report" },
  openGraph: {
    type: "website",
    url: "/report",
    siteName: "GapLoom",
    title: "Sample CV-to-job evidence report | GapLoom",
    description:
      "See how a sample report explains CV evidence, readiness, priority gaps, and next steps.",
  },
  twitter: {
    card: "summary",
    title: "Sample CV-to-job evidence report | GapLoom",
    description:
      "See how a sample report explains CV evidence, readiness, priority gaps, and next steps.",
  },
};

export default function ReportPage() {
  const assessed = sample.coverage.total - sample.coverage.unknown;
  const statuses = ["matched", "weak", "missing", "unknown"] as const;
  const mandatory = sample.requirements.filter(
    (requirement) => requirement.mandatory,
  );
  return (
    <SiteShell active="report">
      <div className={styles.sectionTop}>
        <div>
          <h1 className="page-heading">Your evidence. Your next move.</h1>
          <p className="muted-copy">
            {sample.jobTitle} · {sample.company}
          </p>
        </div>
        <span className={styles.samplePill}>
          Sample report · illustrative CV
        </span>
      </div>
      <ReadinessSummary
        headingLevel={2}
        jobTitle={sample.jobTitle}
        score={sample.readinessScore}
        required={sample.requiredScore}
        preferred={sample.preferredScore}
        assessed={assessed}
        matched={
          sample.matches.filter((match) => match.status === "matched").length
        }
        total={sample.coverage.total}
        recommendation={sample.recommendation.type}
        label="Readiness summary"
      />
      <div className={styles.statusCounts}>
        {statuses.map((status) => (
          <span key={status} className={`status-badge status-${status}`}>
            <strong>
              {sample.matches.filter((match) => match.status === status).length}
            </strong>{" "}
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </span>
        ))}
      </div>
      <section
        className={styles.eligibility}
        aria-labelledby="eligibility-title"
      >
        <CheckCircle2 size={21} />
        <div>
          <h2 id="eligibility-title">Eligibility in this sample</h2>
          {mandatory.map((requirement) => {
            const match = sample.matches.find(
              (item) => item.requirementId === requirement.id,
            );
            return (
              <p key={requirement.id}>
                <strong>{requirement.name}:</strong>{" "}
                {match?.status === "matched"
                  ? "Supported by the CV."
                  : "Check this requirement before applying."}{" "}
                Eligibility items count toward readiness, but stay outside the
                learning plan.
              </p>
            );
          })}
        </div>
      </section>
      <section
        className={styles.reportSection}
        aria-labelledby="evidence-title"
      >
        <div className={styles.sectionTop}>
          <div>
            <h2 id="evidence-title">Behind every assessment</h2>
            <p className="muted-copy">CV evidence, not keyword counts.</p>
          </div>
        </div>
        <div className={`surface ${styles.evidenceTable}`}>
          <div className={styles.evidenceHeader}>
            <span>Job requirement</span>
            <span>Assessment</span>
            <span>What the CV proves</span>
          </div>
          {sample.requirements.map((requirement) => {
            const match = sample.matches.find(
              (item) => item.requirementId === requirement.id,
            );
            if (!match) return null;
            return (
              <article className={styles.evidenceRow} key={requirement.id}>
                <div>
                  <h3>{requirement.name}</h3>
                  <span className={styles.smallCopy}>
                    {requirement.importance}
                    {requirement.mandatory ? " · eligibility" : ""}
                  </span>
                </div>
                <div>
                  <span className={`status-badge status-${match.status}`}>
                    {match.status.charAt(0).toUpperCase() +
                      match.status.slice(1)}
                  </span>
                  <span className={styles.sourceLabel}>
                    {match.source === "user-confirmed"
                      ? "Self-reported"
                      : "CV assessment"}
                  </span>
                </div>
                <div>
                  {match.evidence && (
                    <blockquote className="evidence-quote">
                      “{match.evidence}”
                    </blockquote>
                  )}
                  <p>{match.explanation}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <section className={styles.reportSection} aria-labelledby="gaps-title">
        <div className={styles.sectionTop}>
          <h2 id="gaps-title">Build the evidence that matters</h2>
          <span className={styles.smallCopy}>
            Ranked by importance, effort and proof
          </span>
        </div>
        <div className={styles.gapGrid}>
          {sample.gaps.map((gap, index) => {
            const requirement = sample.requirements.find(
              (item) => item.id === gap.requirementId,
            );
            return (
              <article
                key={gap.requirementId}
                className={`surface ${styles.gapCard}`}
              >
                <div className={styles.cardTop}>
                  <span>Priority {index + 1}</span>
                  <span>{gap.estimatedHours} hours</span>
                </div>
                <h3>{requirement?.name}</h3>
                <p className="muted-copy">
                  {gap.provableByProject
                    ? "Build a portfolio deliverable to show practical evidence."
                    : "Develop this skill with focused practice."}
                </p>
                <a className={styles.textLink} href="#roadmap">
                  Find it in your plan
                </a>
              </article>
            );
          })}
        </div>
      </section>
      <section
        id="roadmap"
        className={styles.reportSection}
        aria-labelledby="roadmap-title"
      >
        <div className={styles.sectionTop}>
          <div>
            <h2 id="roadmap-title">14 days. More to show.</h2>
            <p className="muted-copy">
              A sample plan within {sample.hoursPerDay} hours per day. Day 14
              brings the proof back to your CV.
            </p>
          </div>
          <span className={styles.samplePill}>Sample learning plan</span>
        </div>
        <div className={`surface ${styles.roadmap}`}>
          {sample.roadmap.map((task) => (
            <details className={styles.roadmapDay} key={task.day}>
              <summary>
                <span className={styles.dayLabel}>Day {task.day}</span>
                <span>{task.title}</span>
                <span className={styles.duration}>
                  {task.durationMinutes} min
                </span>
                <ChevronRight size={16} />
              </summary>
              <div className={styles.taskBody}>
                <p>{task.activity}</p>
                <p>
                  <strong>Deliverable:</strong> {task.deliverable}
                </p>
                <div className={styles.resourceLinks}>
                  {task.resourceIds.map((id) => {
                    const resource = resources.find((item) => item.id === id);
                    return resource ? (
                      <a
                        key={id}
                        href={resource.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {resource.title} <ArrowUpRight size={14} />
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ) : null;
                  })}
                </div>
              </div>
            </details>
          ))}
        </div>
      </section>
      <section
        className={styles.reportSection}
        aria-labelledby="recommendation-title"
      >
        <div className={`surface ${styles.recommendation}`}>
          <CircleHelp size={26} />
          <div>
            <h2 id="recommendation-title">A next step, not a verdict.</h2>
            {sample.recommendation.reasons.map((reason) => (
              <p key={reason}>{reason}</p>
            ))}
            <p className="muted-copy">
              You can apply while you build. This report does not decide whether
              you should get the job.
            </p>
          </div>
          <Button asChild variant="secondary">
            <Link href="/analyze">Bring your own CV</Link>
          </Button>
        </div>
      </section>
      <p className={styles.privacy}>
        This sample is static. It saves no report or personal data.
      </p>
    </SiteShell>
  );
}

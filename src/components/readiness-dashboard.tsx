import { LiveRoadmap } from "./live-roadmap";
import type { z } from "zod";
import type { Match, Requirement, RoadmapTask } from "@/lib/schemas";
import type { matchOutputSchema } from "@/lib/schemas/routes";
import { computeReadiness, type ReadinessResult } from "@/lib/engine/readiness";
import { Button } from "./ui/button";
import { ReadinessArc } from "./readiness-arc";
import styles from "./screens.module.css";

type Estimates = z.infer<typeof matchOutputSchema>["effortEstimates"];
const statuses = ["matched", "weak", "missing", "unknown"] as const;
const formatScore = (score: number | null) =>
  score === null ? "—" : `${Math.round(score * 10) / 10}%`;

export function ReadinessDashboard({
  jobTitle,
  hoursPerDay,
  requirements,
  matches,
  effortEstimates,
  onRetry,
  initialRoadmap,
  onRoadmapChange,
}: {
  jobTitle: string;
  hoursPerDay: number;
  requirements: Requirement[];
  matches: Match[];
  effortEstimates: Estimates;
  onRetry: () => void;
  initialRoadmap?: RoadmapTask[];
  onRoadmapChange?: (tasks: RoadmapTask[]) => void;
}) {
  let readiness: ReadinessResult;
  try {
    readiness = computeReadiness(requirements, matches, effortEstimates);
  } catch {
    return (
      <div role="alert" className={styles.extractionError}>
        <h3>Unable to calculate readiness</h3>
        <p>
          Some assessment details are incomplete. Restore your original
          assessments or review the evidence again.
        </p>
        <Button onClick={onRetry}>Review evidence again</Button>
      </div>
    );
  }
  const assessed = readiness.coverage.total - readiness.coverage.unknown;
  return (
    <section
      aria-labelledby="live-readiness-title"
      className={styles.liveReadiness}
    >
      <h2 id="live-readiness-title">Your readiness, with evidence</h2>
      <section
        className={styles.summaryGrid}
        aria-label="Live readiness summary"
      >
        <div className={`surface ${styles.arcSummary}`}>
          <h3 className={styles.arcJobTitle}>{jobTitle}</h3>
          <ReadinessArc
            score={readiness.readinessScore}
            assessed={assessed}
            matched={readiness.counts.matched}
            total={readiness.coverage.total}
          />
          <div>
            <h3>{readiness.recommendation.type}</h3>
            <p>
              Based on {assessed} of {readiness.coverage.total} requirements.{" "}
              {readiness.coverage.unknown} unknown.
            </p>
            {readiness.readinessScore === null && (
              <p>
                No requirements can be assessed yet. Review the unknown
                assessments to add context.
              </p>
            )}
            <p className={styles.smallCopy}>
              This is an evidence-readiness estimate, not an ATS score or hiring
              probability.
            </p>
          </div>
        </div>
        <div className={`surface ${styles.breakdown}`}>
          <div>
            <span>Required</span>
            <strong>{formatScore(readiness.requiredScore)}</strong>
          </div>
          <div>
            <span>Preferred</span>
            <strong>{formatScore(readiness.preferredScore)}</strong>
          </div>
          <p className={styles.smallCopy}>
            Required evidence carries 70% of the score. Preferred evidence
            carries 30%. If only one group can be assessed, it carries the full
            score. A dash means no assessed requirements.
          </p>
        </div>
      </section>
      <div className={styles.statusCounts} aria-label="Assessment counts">
        {statuses.map((status) => (
          <span key={status} className={`status-badge status-${status}`}>
            <strong>{readiness.counts[status]}</strong>{" "}
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </span>
        ))}
      </div>
      {readiness.mandatoryWarnings.length > 0 && (
        <section
          className="eligibility-warning"
          aria-labelledby="live-eligibility-title"
        >
          <h3 id="live-eligibility-title">Eligibility needs your attention</h3>
          <p>
            These requirements are missing, weak or unknown. Confirm them before
            applying. They remain outside your learning gaps.
          </p>
          <ul>
            {readiness.mandatoryWarnings.map((requirement) => (
              <li key={requirement.id}>
                <strong>{requirement.name}</strong> — {requirement.description}
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className={`surface ${styles.liveRecommendation}`}>
        <h3>Why this next step</h3>
        <ul>
          {readiness.recommendation.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
        <p className="muted-copy">
          You can still apply while building evidence. This recommendation does
          not decide whether you should get the job.
        </p>
      </div>
      <section className={styles.liveGaps} aria-labelledby="live-gaps-title">
        <h3 id="live-gaps-title">Your priority learning gaps</h3>
        {readiness.gaps.length === 0 ? (
          <p className={styles.extractionScope}>
            No learning gaps can be ranked from the current assessments. Unknown
            and eligibility items are not learning gaps.
          </p>
        ) : (
          <div className={styles.gapGrid}>
            {readiness.gaps.map((gap, index) => {
              const requirement = requirements.find(
                (item) => item.id === gap.requirementId,
              )!;
              return (
                <article
                  key={gap.requirementId}
                  className={`surface ${styles.gapCard}`}
                >
                  <div className={styles.cardTop}>
                    <span>Priority {index + 1}</span>
                    <span>{gap.estimatedHours} hours</span>
                  </div>
                  <h4>{requirement.name}</h4>
                  <p className="muted-copy">
                    {gap.provableByProject
                      ? "Can be demonstrated through a portfolio project."
                      : "Needs learning evidence beyond a portfolio project."}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>
      <LiveRoadmap
        initialRoadmap={initialRoadmap}
        onRoadmapChange={onRoadmapChange}
        key={JSON.stringify({ hoursPerDay, gaps: readiness.gaps, matches })}
        hoursPerDay={hoursPerDay}
        gaps={readiness.gaps}
        requirements={requirements}
      />
    </section>
  );
}

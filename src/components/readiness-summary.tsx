import { ReadinessArc } from "./readiness-arc";
import styles from "./readiness-summary.module.css";

const percentage = (value: number | null) =>
  value === null ? "—" : `${Math.round(value * 10) / 10}%`;

export function ReadinessSummary({
  jobTitle,
  score,
  required,
  preferred,
  assessed,
  matched,
  total,
  recommendation,
  label,
  headingLevel = 3,
}: {
  jobTitle: string;
  score: number | null;
  required: number | null;
  preferred: number | null;
  assessed: number;
  matched: number;
  total: number;
  recommendation: string;
  label: string;
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <section className={styles.summary} aria-label={label}>
      <div className={`surface ${styles.main}`}>
        <Heading>{recommendation}</Heading>
        <p>
          Based on {assessed} of {total} requirements. {total - assessed}{" "}
          unknown.
        </p>
        <p className={styles.job}>{jobTitle}</p>
        <ReadinessArc
          score={score}
          assessed={assessed}
          matched={matched}
          total={total}
        />
        {score === null && (
          <p>Review unknown assessments to add evidence and calculate readiness.</p>
        )}
        <p className={styles.note}>
          This is an evidence-readiness estimate, not an ATS score or hiring
          probability.
        </p>
      </div>
      <div className={`surface ${styles.breakdown}`}>
        <p>
          <span>Required</span>
          <strong>{percentage(required)}</strong>
        </p>
        <p>
          <span>Preferred</span>
          <strong>{percentage(preferred)}</strong>
        </p>
        <details>
          <summary>How this score works</summary>
          <p>
            Matched earns full credit. Weak earns half. Missing earns zero.
            Unknown requirements are excluded.
          </p>
          <p>
            Each group score equals its earned credit divided by its assessed
            requirements, multiplied by 100.
          </p>
          <p>
            Required evidence carries 70% of the score. Preferred evidence
            carries 30%. If only one group can be assessed, it carries the full
            score. A dash means no assessed requirements.
          </p>
          {score !== null && required !== null && preferred !== null && (
            <p>
              This report combines 70% of the required score with 30% of the
              preferred score. Readiness is {percentage(score)} after rounding.
            </p>
          )}
        </details>
      </div>
    </section>
  );
}

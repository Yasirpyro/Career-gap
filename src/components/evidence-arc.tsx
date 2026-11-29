import styles from "./screens.module.css";
import { sample } from "./sample";
import { ReadinessArc } from "./readiness-arc";

export function EvidenceArc() {
  return (
    <figure className={styles.heroArcCard}>
      <div className={styles.heroArcHeading}>
        <h2>{sample.jobTitle}</h2>
        <span className={styles.samplePill}>Sample data</span>
      </div>
      <ReadinessArc
        score={sample.readinessScore}
        assessed={sample.coverage.total - sample.coverage.unknown}
        matched={
          sample.matches.filter((match) => match.status === "matched").length
        }
        total={sample.coverage.total}
      />
    </figure>
  );
}

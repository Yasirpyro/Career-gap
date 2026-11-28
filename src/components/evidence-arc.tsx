import styles from "./screens.module.css";
import { sample } from "./sample";

export function EvidenceArc() {
  const assessed = sample.coverage.total - sample.coverage.unknown;
  return (
    <figure
      className={styles.arcFigure}
      aria-label={`Sample readiness: ${sample.readinessScore} percent. ${assessed} of ${sample.coverage.total} requirements assessed.`}
    >
      <div className={styles.arcTop}>
        <span className={styles.samplePill}>Sample report</span>
      </div>
      <div className={styles.arcCanvas}>
        <svg viewBox="0 0 480 285" role="presentation" aria-hidden="true">
          <defs>
            <linearGradient id="arc-color" x1="0" y1="0" x2="0.9" y2="1">
              <stop offset="0" stopColor="#f7c7b9" />
              <stop offset="1" stopColor="#ed4c2e" />
            </linearGradient>
          </defs>
          <path
            d="M25 250 A215 215 0 0 1 455 250 L370 250 A130 130 0 0 0 110 250Z"
            fill="url(#arc-color)"
          />
          <path d="M25 250 A130 130 0 0 1 285 250Z" fill="#dedfda" />
          <path d="M25 250 A60 60 0 0 1 145 250Z" fill="#f9f9f6" />
          <line x1="25" y1="250" x2="455" y2="250" stroke="#b6bab1" />
          <circle cx="240" cy="35" r="4" fill="#ed4c2e" />
          <circle cx="155" cy="120" r="4" fill="#ed4c2e" />
          <circle cx="85" cy="190" r="4" fill="#777c72" />
          <text
            x="240"
            y="19"
            textAnchor="middle"
            fontSize="18"
            fill="currentColor"
          >
            {sample.coverage.total} requirements
          </text>
          <text
            x="155"
            y="104"
            textAnchor="middle"
            fontSize="18"
            fill="currentColor"
          >
            {assessed} assessed
          </text>
          <text
            x="85"
            y="174"
            textAnchor="middle"
            fontSize="18"
            fill="currentColor"
          >
            {
              sample.matches.filter((match) => match.status === "matched")
                .length
            }{" "}
            matched
          </text>
        </svg>
      </div>
      <figcaption>
        <span>{sample.jobTitle}</span>
        <span className={styles.arcScore}>
          {sample.readinessScore}% <small>readiness</small>
        </span>
      </figcaption>
    </figure>
  );
}

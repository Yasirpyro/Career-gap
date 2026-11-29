import type { CSSProperties } from "react";
import styles from "./screens.module.css";

export function ScoreRing({ score }: { score: number | null }) {
  return (
    <div
      className={styles.scoreRing}
      style={{ "--readiness": `${score ?? 0}%` } as CSSProperties}
    >
      <div className={styles.ringInner}>
        <strong>
          {score === null ? "—" : Math.round(score * 10) / 10}
          {score !== null && <span>%</span>}
        </strong>
        <small>CV readiness</small>
      </div>
    </div>
  );
}

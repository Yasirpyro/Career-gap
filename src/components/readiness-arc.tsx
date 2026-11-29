"use client";

import { useEffect, useState } from "react";
import styles from "./readiness-arc.module.css";

type Props = {
  score: number | null;
  assessed: number;
  matched: number;
  total: number;
};
const percent = (value: number) =>
  Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
const display = (value: number) => Math.round(value * 10) / 10;

export function ReadinessArc({ score, assessed, matched, total }: Props) {
  const [progress, setProgress] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let start: number | null = null;
    const animate = (time: number) => {
      if (motion.matches) {
        setProgress(1);
        return;
      }
      start ??= time;
      const elapsed = Math.min((time - start) / 800, 1);
      setProgress(1 - Math.pow(1 - elapsed, 3));
      if (elapsed < 1) frame = requestAnimationFrame(animate);
    };
    if (motion.matches) {
      // Reduced motion must show final values before an animation frame.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setProgress(1);
    } else {
      frame = requestAnimationFrame(animate);
    }
    const finish = () => {
      if (motion.matches) {
        cancelAnimationFrame(frame);
        setProgress(1);
      }
    };
    motion.addEventListener("change", finish);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", finish);
    };
  }, [score, assessed, matched, total]);
  const rings = [
    {
      key: "readiness",
      radius: 224,
      value: score === null ? 0 : percent(score),
      label: "readiness",
      text: score === null ? "—" : `${display(score)}%`,
    },
    {
      key: "assessed",
      radius: 192,
      value: total > 0 ? percent((assessed / total) * 100) : 0,
      label: "assessed",
      text: `${assessed} of ${total}`,
    },
    {
      key: "matched",
      radius: 160,
      value: total > 0 ? percent((matched / total) * 100) : 0,
      label: "matched",
      text: `${matched} of ${total}`,
    },
  ];
  const active = focused ?? hovered;
  const description = `Readiness ${score === null ? "unavailable" : `${display(score)} percent`}. ${assessed} of ${total} requirements assessed. ${matched} matched.`;
  return (
    <div className={styles.root} data-readiness-arc>
      <div className={styles.chart}>
        <svg viewBox="0 0 472 260" role="img" aria-label={description}>
          {rings.map((ring, index) => {
            const path = `M ${236 - ring.radius} 236 A ${ring.radius} ${ring.radius} 0 0 1 ${236 + ring.radius} 236`;
            const value = ring.value * progress;
            return (
              <g
                key={ring.key}
                data-ring={ring.key}
                className={styles.ring}
                style={{
                  opacity: active === null || active === index ? 1 : 0.4,
                }}
                onMouseEnter={() => setHovered(index)}
                onMouseLeave={() => setHovered(null)}
              >
                <path d={path} pathLength={100} className={styles.track} />
                <path
                  data-fill
                  d={path}
                  pathLength={100}
                  className={styles.fill}
                  strokeDasharray={`${value} 100`}
                  visibility={value > 0 ? "visible" : "hidden"}
                />
              </g>
            );
          })}
        </svg>
        <div className={styles.center} aria-hidden="true">
          <span>{score === null ? "—" : display(score * progress)}</span>
          <small>
            {score === null ? "readiness unavailable" : "readiness"}
          </small>
        </div>
      </div>
      <ul className={styles.legend}>
        {rings.map((ring, index) => (
          <li
            key={ring.key}
            data-legend={ring.key}
            tabIndex={0}
            onFocus={() => setFocused(index)}
            onBlur={() => setFocused(null)}
            onMouseEnter={() => setHovered(index)}
            onMouseLeave={() => setHovered(null)}
          >
            <strong>{ring.text}</strong> {ring.label}
          </li>
        ))}
      </ul>
      <p className={styles.explanation}>
        Matched counts full. Weak counts half. Unknown is excluded.
      </p>
    </div>
  );
}

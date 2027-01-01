import type { ReactNode } from "react";
import { SiteShell } from "@/components/site-shell";
import styles from "@/components/screens.module.css";

export function PolicyPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <SiteShell active="legal">
      <article className={styles.policyPage}>
        <h1 className="page-heading">{title}</h1>
        <p className={styles.policyStatus}>
          Effective January 1, 2027 · Last updated January 1, 2027
        </p>
        <div className={styles.policyBody}>{children}</div>
      </article>
    </SiteShell>
  );
}

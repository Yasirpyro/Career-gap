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
          Last updated January 1, 2027
        </p>
        <div
          role="note"
          aria-label="Publication status"
          className={`surface ${styles.policyNotice}`}
        >
          These draft policies are for review before final publication. Obtain a
          qualified legal review as needed.
        </div>
        <div className={styles.policyBody}>{children}</div>
      </article>
    </SiteShell>
  );
}

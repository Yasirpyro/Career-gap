import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { EvidenceArc } from "@/components/evidence-arc";
import { sample } from "@/components/sample";
import styles from "@/components/screens.module.css";
import polish from "@/components/landing.module.css";

export default function Home() {
  const javascriptEvidence = sample.matches.find(
    (match) => match.requirementId === "js",
  )?.evidence;
  return (
    <SiteShell active="home">
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <h1 className="hero-heading">
            YOUR NEXT
            <br />
            STEP. PROVEN.
          </h1>
          <p className={styles.heroDescription}>
            See what your CV proves. Find what’s missing.
            <br className={styles.desktopBreak} /> Build the evidence for your
            next opportunity.
          </p>
          <div className={styles.actions}>
            <Button asChild>
              <Link href="/analyze">
                Start with your CV <ArrowUpRight size={17} />
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/report">
                Try example <ArrowUpRight size={17} />
              </Link>
            </Button>
          </div>
          <p className={styles.heroNote}>
            For students and fresh graduates. No account needed.
          </p>
        </div>
        <EvidenceArc />
      </section>
      <ol className={polish.steps} aria-label="How GapLoom works">
        <li>
          <p>
            Bring your CV<span>And a job you want.</span>
          </p>
        </li>
        <li>
          <p>
            See the evidence<span>Every requirement, explained.</span>
          </p>
        </li>
        <li>
          <p>
            Build what’s missing<span>A focused 14-day plan.</span>
          </p>
        </li>
      </ol>
      <section aria-labelledby="sample-title" className={styles.previewSection}>
        <div className={styles.sectionTop}>
          <h2 id="sample-title">A clearer picture of your fit</h2>
          <Link href="/report">
            Explore sample <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className={polish.evidenceGrid}>
          <article className={`surface ${styles.previewCard}`}>
            <div className={styles.cardTop}>
              <span>More than a score</span>
              <span className="status-badge status-weak">Weak evidence</span>
            </div>
            <h3>JavaScript</h3>
            <blockquote className="evidence-quote">
              “{javascriptEvidence}”
            </blockquote>
            <p className="muted-copy">
              Coursework shows familiarity. A project would show practical
              experience.
            </p>
          </article>
          <article className={`surface ${styles.previewCard}`}>
            <div className={styles.cardTop}>
              <span>Your next move</span>
              <ArrowUpRight size={18} />
            </div>
            <h3>Apply while learning.</h3>
            <p className="muted-copy">
              Make a Git collaboration example. Add a JavaScript demo. Show your
              work.
            </p>
            <Link className={styles.textLink} href="/report#roadmap">
              See the 14-day plan <ArrowUpRight size={16} />
            </Link>
          </article>
        </div>
        <p className={styles.disclaimer}>
          A sample evidence-readiness estimate. Not an ATS score or hiring
          probability.
        </p>
      </section>
    </SiteShell>
  );
}

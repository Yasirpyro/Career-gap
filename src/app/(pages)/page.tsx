import Link from "next/link";
import { ArrowDown, ArrowUpRight, Check } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { EvidenceArc } from "@/components/evidence-arc";
import { sample } from "@/components/sample";
import { ScoreRing } from "@/components/score-ring";
import styles from "@/components/screens.module.css";

export default function Home() {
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
      <section className={styles.steps} aria-label="How CareerGap works">
        <div>
          <span className={styles.stepNumber}>01</span>
          <p>
            Bring your CV<span>And a job you want.</span>
          </p>
        </div>
        <div>
          <span className={styles.stepNumber}>02</span>
          <p>
            See the evidence<span>Every requirement, explained.</span>
          </p>
        </div>
        <div>
          <span className={styles.stepNumber}>03</span>
          <p>
            Build what’s missing<span>A focused 14-day plan.</span>
          </p>
        </div>
      </section>
      <section aria-labelledby="sample-title" className={styles.previewSection}>
        <div className={styles.sectionTop}>
          <h2 id="sample-title">A clearer picture of your fit</h2>
          <Link href="/report">
            Explore sample <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className={styles.previewGrid}>
          <article className={`surface ${styles.previewCard}`}>
            <div className={styles.cardTop}>
              <span>Sample Studio</span>
              <ArrowUpRight size={18} />
            </div>
            <h3>{sample.jobTitle}</h3>
            <div className={styles.scoreRow}>
              <ScoreRing score={sample.readinessScore} />
              <ul className={styles.cleanList}>
                <li>
                  <Check size={14} /> HTML &amp; CSS evidence
                </li>
                <li>
                  <Check size={14} /> Relevant degree
                </li>
                <li>
                  <ArrowDown size={14} /> Git evidence to build
                </li>
              </ul>
            </div>
          </article>
          <article className={`surface ${styles.previewCard}`}>
            <div className={styles.cardTop}>
              <span>More than a score</span>
              <span className="status-badge status-weak">Weak evidence</span>
            </div>
            <h3>JavaScript</h3>
            <blockquote className="evidence-quote">
              “Completed introductory JavaScript coursework.”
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

import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/policy-page";

export const metadata: Metadata = {
  title: "Terms of use",
  description:
    "Eligibility, service limits, and terms for using GapLoom's CV evidence and job-fit tools.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <PolicyPage title="Terms of use">
      <p>
        These terms govern your use of GapLoom at gaploom.online. Yasir Shaikh
        operates the service from Sindh, Pakistan.
      </p>

      <section>
        <h2>Who can use GapLoom?</h2>
        <p>
          You must be at least 18 years old to use the service or create an
          account.
        </p>
      </section>

      <section>
        <h2>What the service does</h2>
        <p>
          GapLoom compares CV text with one job description. It shows
          requirement evidence, a readiness estimate, priority gaps, and a
          14-day learning plan. Analysis works without an account. Google
          sign-in is optional and saves selected information to your skill
          profile.
        </p>
      </section>

      <section>
        <h2>Review results before you rely on them</h2>
        <p>
          AI-generated results can be incomplete or incorrect. Check them
          against the original CV and job description. You can correct an
          assessment; a correction is self-reported.
        </p>
        <p>
          The readiness estimate is not an ATS score, hiring probability,
          employment advice, or a hiring decision. GapLoom does not verify
          real-world skills, qualifications, or work history.
        </p>
      </section>

      <section>
        <h2>Your content and job links</h2>
        <p>
          Submit information you have the right to use. You are responsible for
          getting permission before submitting another person&apos;s personal
          information. The app sends CV and job-description data to AI
          providers as explained in the{" "}
          <Link href="/privacy">Privacy policy</Link>.
        </p>
        <p>
          The job importer fetches accessible public pages. It does not bypass
          login controls or use your browser cookies.
        </p>
      </section>

      <section>
        <h2>Accounts and stored information</h2>
        <p>
          Reports and PDFs are stored in your browser. Your optional cloud
          profile stores only information you choose to save. You can delete
          local items, remove profile items, or delete your GapLoom account
          using the available controls. Account deletion does not delete your
          Google account or browser data.
        </p>
        <p>
          Read the <Link href="/privacy">Privacy policy</Link> for data uses,
          providers, storage, and retention.
        </p>
      </section>

      <section>
        <h2>Third-party services and availability</h2>
        <p>
          Cloudflare, AI providers, Firebase, public job sites, and browser
          storage can be unavailable or change their services. GapLoom may
          become unavailable, return incomplete results, or ask you to retry.
        </p>
      </section>

      <section>
        <h2>Changes and termination</h2>
        <p>
          The operator may update the service or these terms. The latest terms
          will appear on this page with an updated date. Stop using the service
          if you do not accept a change.
        </p>
      </section>

      <section>
        <h2>Governing law</h2>
        <p>
          These terms are governed by the laws of Pakistan. Courts with
          jurisdiction in Sindh, Pakistan, will hear disputes, subject to
          consumer rights that applicable law does not allow the operator to
          limit.
        </p>
      </section>

      <section>
        <h2>Contact</h2>
        <p>
          Legal contact:{" "}
          <a href="mailto:yasir@gaploom.online">yasir@gaploom.online</a>
        </p>
      </section>
    </PolicyPage>
  );
}

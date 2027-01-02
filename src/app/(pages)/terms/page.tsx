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
          sign-in is optional. Your skill profile stores selected information;
          saved reports sync only after you explicitly enable report sync.
          Original PDF files stay in your browser and are not uploaded.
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
          Submit information you have the right to use. Do not submit another
          person&apos;s CV or personal information without their consent. The
          app sends data to AI providers only as described in the{" "}
          <Link href="/privacy">Privacy policy</Link>.
        </p>
        <p>
          The job importer fetches accessible public pages. It does not bypass
          login controls or use your browser cookies.
        </p>
      </section>

      <section>
        <h2>Acceptable use</h2>
        <p>You must not:</p>
        <ul>
          <li>
            Scrape, crawl, or automate requests to the service without written
            permission.
          </li>
          <li>
            Submit another person&apos;s personal information without their
            consent or use the service unlawfully.
          </li>
          <li>
            Reverse-engineer the service, bypass access controls or rate limits,
            or interfere with its security.
          </li>
          <li>
            Overload, disrupt, or attempt to impair the service or its
            providers.
          </li>
        </ul>
        <p>
          The operator may suspend access or terminate an account for abuse,
          unlawful use, or security risks.
        </p>
      </section>

      <section>
        <h2>Your content and GapLoom intellectual property</h2>
        <p>
          You retain rights to content you submit. GapLoom does not claim
          ownership of reports or plans generated for you. Your rights in
          generated output depend on applicable law. Outputs may not qualify
          for exclusive copyright and may resemble other generated results.
        </p>
        <p>
          GapLoom and its licensors own the service software, design, name,
          logos, and original site content. These terms do not transfer those
          rights to you.
        </p>
      </section>

      <section>
        <h2>Accounts and stored information</h2>
        <p>
          Drafts, reports, and PDF files are stored in your browser. If you
          enable report sync, saved reports are also stored in your Firebase
          profile until you delete them, clear the cloud profile, or delete
          your GapLoom account. Original PDF files are not uploaded. PDF files
          uploaded by an earlier version, if any, are not removed by this
          version. Account deletion does not delete your Google account or
          browser data.
        </p>
        <p>
          Read the <Link href="/privacy">Privacy policy</Link> for data uses,
          providers, storage, and retention.
        </p>
      </section>

      <section>
        <h2>Availability and warranty disclaimer</h2>
        <p>
          GapLoom is provided “as is” and “as available,” to the maximum extent
          permitted by law. We do not warrant uninterrupted service, error-free
          results, or the accuracy of AI-generated assessments or plans.
        </p>
      </section>

      <section>
        <h2>Limits on liability</h2>
        <p>
          To the maximum extent permitted by law, GapLoom is not liable for
          indirect, incidental, special, consequential, or punitive loss. This
          includes decisions made based on readiness scores, evidence reviews,
          or learning plans.
        </p>
        <p>
          To the maximum extent permitted by law, the operator&apos;s total
          liability for claims related to GapLoom will not exceed USD 50.
          Nothing in these terms limits liability that applicable law does not
          allow us to limit.
        </p>
      </section>

      <section>
        <h2>Third-party services</h2>
        <p>
          Cloudflare, AI providers, Firebase, public job sites, and browser
          storage can be unavailable or change their services. Their own terms
          apply to their services.
        </p>
      </section>

      <section>
        <h2>Changes to these terms</h2>
        <p>
          The operator may update the service or these terms. The latest terms
          will appear on this page with an updated date. Stop using the service
          if you do not accept a change.
        </p>
      </section>

      <section>
        <h2>EU and UK users</h2>
        <p>
          If EU or UK data-protection law applies, GapLoom asks for separate
          consent before sending CV data to AI providers. You can refuse, but
          CV evidence review will not run. You can withdraw consent before a
          later request. The <Link href="/privacy">Privacy policy</Link>{" "}
          explains your data rights and how to contact us.
        </p>
        <p>
          These terms do not remove consumer rights that applicable law does
          not allow the operator to limit.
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

import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/policy-page";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "How GapLoom handles CVs, job descriptions, browser reports, and optional cloud profiles.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <PolicyPage title="Privacy policy">
      <p>
        Yasir Shaikh operates GapLoom from Sindh, Pakistan. This policy explains
        information processed when you use gaploom.online.
      </p>

      <section>
        <h2>Information GapLoom processes</h2>
        <ul>
          <li>
            CV text, job-description text, imported public job URLs, study-time
            settings, analysis results, and corrections you make.
          </li>
          <li>
            Drafts stay in this browser. Saved reports can contain your CV
            text, job description, evidence, and plan. They stay in this
            browser by default.
          </li>
          <li>
            Uploaded PDF files and extracted text stay in this browser&apos;s
            IndexedDB by default. Drafts are not uploaded.
          </li>
          <li>
            Existing local reports are imported only after you explicitly
            enable report sync. PDF files are never imported or uploaded.
          </li>
          <li>
            By default, your cloud skill profile stores only evidence you
            select, skills, job context, and project notes or links. It does not
            store your complete CV or job description. If you separately
            enable saved-report sync, your Firebase profile also stores full
            saved report data, including CV text, job-description text,
            evidence, and your plan. Original PDF files stay in this browser
            and are not uploaded. Synced reports remain until you delete them
            or your account.
          </li>
          <li>
            The browser keeps an account association for synced reports.
            Reports linked to another account are not imported into the
            signed-in account.
          </li>
          <li>
            If you sign in with Google, Firebase Authentication processes your
            account identifiers and sign-in information.
          </li>
          <li>
            If you save profile items, Firebase Firestore stores the selected
            evidence, skills, job context, and project notes or links.
          </li>
          <li>
            The app hashes request IP addresses with SHA-256 in process memory
            for rate limiting. This is pseudonymous data, not anonymous data.
          </li>
        </ul>
      </section>

      <section>
        <h2>When information is sent to providers</h2>
        <ul>
          <li>
            Requirement extraction sends the job description to Google Gemini.
            Evidence review sends your CV and job requirements to Gemini only
            after you check the consent box.
          </li>
          <li>
            If Gemini fails, GapLoom may retry evidence review with Groq. The
            retry sends the same CV and job requirement data.
          </li>
          <li>
            GapLoom calculates readiness and builds the learning plan in code.
            It does not send roadmap requests to an AI provider.
          </li>
          <li>
            Job-link import fetches the public page on the app server. It does
            not use your browser cookies or run the page&apos;s scripts.
          </li>
          <li>
            Generated results can be cached for up to 15 minutes. A configured
            Upstash shared cache stores encrypted results, which can include
            evidence snippets. GapLoom does not intentionally write CV or job
            text to its application logs.
          </li>
        </ul>
        <p>
          Cloudflare hosts GapLoom. Cloudflare, Google, Groq, Firebase, and
          Upstash may process information to provide their services. Their
          retention and processing locations depend on their terms and account
          settings. GapLoom does not enforce a Pakistan-only processing region.
        </p>
      </section>

      <section>
        <h2>Security</h2>
        <p>
          Data sent between your browser and GapLoom uses TLS. Firestore rules
          block direct browser database access and profile endpoints verify
          Firebase account tokens. Uploaded PDF files stay in browser storage.
          Rate-limit IP hashes stay in process memory and are not anonymized.
          No online service can guarantee perfect security.
        </p>
      </section>

      <section>
        <h2>Analytics and cookies</h2>
        <p>
          Cloudflare Web Analytics is enabled. Its browser beacon collects
          page-performance metrics. Cloudflare states that Web Analytics does
          not collect or use visitors&apos; personal data and does not track
          visitors across customer sites. GapLoom does not use advertising
          analytics, cross-site ad tracking, or advertising cookies. Cloudflare
          may process connection and security information to deliver the site.
        </p>
        <p>
          See{" "}
          <a href="https://developers.cloudflare.com/web-analytics/about/">
            Cloudflare Web Analytics data details
          </a>{" "}
          and the{" "}
          <a href="https://www.cloudflare.com/privacypolicy/">
            Cloudflare privacy policy
          </a>
          .
        </p>
      </section>

      <section>
        <h2>How long information remains</h2>
        <ul>
          <li>
            Browser drafts, reports, and PDFs remain until you delete them or
            clear this site&apos;s browser storage.
          </li>
          <li>
            Synced reports remain in your cloud profile until you delete them,
            clear the cloud profile, or delete your GapLoom account. Deletion
            runs as part of the successful request; if it fails, the app
            reports the failure and the cloud copy may remain until you retry.
          </li>
          <li>
            This version does not upload or manage PDF files in Firebase
            Storage. Any PDF copies uploaded by an earlier version are not
            removed automatically. Delete those files in Firebase Storage if
            any exist.
          </li>
          <li>
            Account deletion runs during your request. After success, the
            Firebase account and profile are deleted. A minimal Firestore
            deletion marker remains to block stale writes. It has no automatic
            expiry.
          </li>
          <li>
            Generated results expire from the app cache within 15 minutes.
            Provider-side retention follows each provider&apos;s terms.
          </li>
        </ul>
      </section>

      <section>
        <h2>How to delete or access your information</h2>
        <p>
          Delete reports, drafts, or saved PDFs using app controls or clear
          this site&apos;s browser storage. When report sync is enabled,
          deleting a saved report also removes its account copy. PDF deletion
          removes only the local file. Clear cloud profile and account deletion
          remove Firestore profile data and saved reports. They do not remove
          any PDF copies uploaded by an earlier version; delete those files in
          Firebase Storage. Account deletion does not delete your Google
          account or local browser data.
        </p>
        <p>
          Contact us to request access to or correction of cloud profile
          information. Provider-held data follows the providers&apos; terms and
          retention rules.
        </p>
      </section>

      <section>
        <h2>EU and UK visitors</h2>
        <p>
          Where GDPR or UK GDPR applies, GapLoom relies on your consent before
          sending CV and job requirement data to AI providers for evidence
          review. You can refuse consent, but CV evidence review will not run.
          You can withdraw consent before a later request. Withdrawal does not
          undo processing completed before withdrawal.
        </p>
        <p>
          Subject to applicable law, you may request access, correction,
          deletion, restriction, portability, or object to processing. You may
          also complain to your local data protection authority. Send requests
          to{" "}
          <a href="mailto:yasir@gaploom.online">yasir@gaploom.online</a>.
        </p>
        <p>
          Information may be processed outside your country by the providers
          listed here. Their transfer terms and safeguards apply to their
          processing.
        </p>
      </section>

      <section>
        <h2>Sale and sharing</h2>
        <p>
          GapLoom does not sell personal information or share it for targeted
          advertising. It shares data with the providers listed above only to
          operate requested features.
        </p>
      </section>

      <section>
        <h2>Who can use GapLoom?</h2>
        <p>
          GapLoom is for people aged 18 or older. Do not create an account or
          submit information if you are under 18.
        </p>
      </section>

      <section>
        <h2>Provider privacy information</h2>
        <ul>
          <li>
            <a href="https://policies.google.com/privacy">Google</a> and{" "}
            <a href="https://ai.google.dev/gemini-api/terms">Gemini API terms</a>
          </li>
          <li>
            <a href="https://groq.com/privacy-policy/">Groq</a>
          </li>
          <li>
            <a href="https://firebase.google.com/support/privacy">Firebase</a>
          </li>
          <li>
            <a href="https://upstash.com/trust/privacy">Upstash</a>, only when
            shared caching is configured
          </li>
        </ul>
      </section>

      <section>
        <h2>Contact</h2>
        <p>
          Privacy contact:{" "}
          <a href="mailto:yasir@gaploom.online">yasir@gaploom.online</a>
        </p>
        <p>
          See the <Link href="/terms">Terms of use</Link>.
        </p>
      </section>
    </PolicyPage>
  );
}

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
        <h2>Information the app processes</h2>
        <ul>
          <li>
            CV text, job-description text, imported public job URLs, study-time
            settings, analysis results, and corrections you make.
          </li>
          <li>
            Drafts and saved reports can contain your CV text, job description,
            evidence, and plan. They stay in this browser&apos;s LocalStorage.
          </li>
          <li>
            Uploaded PDF files and extracted text stay in this browser&apos;s
            IndexedDB until you remove them or clear site storage.
          </li>
          <li>
            If you sign in with Google, Firebase Authentication processes your
            account identifiers and sign-in information.
          </li>
          <li>
            If you save profile items, Firebase Firestore stores the selected
            evidence, skills, job context, and project notes or links. The
            profile does not store your complete CV or job description.
          </li>
          <li>
            API rate limits use the request IP address. The app keeps a hashed
            value in process memory for the 60-second rate-limit window.
          </li>
        </ul>
      </section>

      <section>
        <h2>When information is sent to service providers</h2>
        <ul>
          <li>
            Requirement extraction sends the job description to Google Gemini.
            Evidence matching sends the CV text and extracted requirements to
            Gemini.
          </li>
          <li>
            If the first Gemini request fails and Groq is configured, a retry
            may send the same request data to Groq.
          </li>
          <li>
            GapLoom calculates readiness and builds the plan in application
            code. It does not send roadmap requests to an AI provider.
          </li>
          <li>
            Job-link import fetches the public page on the app server. It does
            not use your browser cookies or run the page&apos;s scripts.
          </li>
          <li>
            Generated results can be cached for up to 15 minutes. A configured
            Upstash shared cache stores encrypted results, which can include
            evidence snippets. The app does not intentionally write CV or job
            description text to its application logs.
          </li>
        </ul>
        <p>
          Cloudflare hosts the application. Cloudflare, Google, Groq, Firebase,
          and Upstash may process data to provide their services. Their
          retention and processing locations depend on their terms and account
          settings. GapLoom does not enforce a Pakistan-only processing region.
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
            Cloud profile items remain until you remove them or delete your
            GapLoom account.
          </li>
          <li>
            Generated results expire from the app cache within 15 minutes.
            Provider-side retention follows each provider&apos;s terms.
          </li>
        </ul>
      </section>

      <section>
        <h2>How to delete your information</h2>
        <p>
          Delete reports, drafts, or saved PDFs using the app controls or clear
          this site&apos;s storage in your browser. The profile page can remove
          saved profile items or delete your GapLoom account and its Firebase
          profile. Deleting your GapLoom account does not delete your Google
          account or browser data.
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
            <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare</a>
          </li>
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
          See the <Link href="/terms">Terms of use</Link> for service terms.
        </p>
      </section>
    </PolicyPage>
  );
}

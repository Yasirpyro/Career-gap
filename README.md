# CareerGap

CareerGap compares CV evidence with job requirements for Pakistani students and fresh graduates.
It shows verified snippets, readiness, priority gaps, and a 14-day learning plan.
The readiness score is a heuristic, not an ATS score or hiring probability.

## Live app and product video

[GapLoom production domain (Cloudflare cutover pending)](https://gaploom.online) | [Watch the workflow demo](docs/demo/careergap-demo.webm)

The 24-second launch film highlights evidence checking, transparent scoring, and a practical improvement workflow.
[Download the launch film](brag-output/brag.mp4) | [View the poster](brag-output/brag.jpg)

A public Google Drive viewer link can replace the download link after upload.
Music: Sascha Ende, [ende.app](https://ende.app/en), [CC BY 4.0](https://ende.app/en/standard-license).

## What makes CareerGap different from a chat conversation?

CareerGap packages the analysis into a repeatable, inspectable workflow:

- Each supported assessment links to a CV snippet checked against the submitted text.
- Code calculates readiness, coverage, eligibility warnings, and gap priorities using published rules.
- Users correct assessments and immediately see scores update. Corrections remain labeled self-reported.
- Prioritized gaps become a budgeted 14-day plan with free resources and portfolio deliverables.
- Reports, PDF exports, reusable CVs, and an optional evidence profile preserve useful results over time.

A chat assistant can discuss these tasks. CareerGap provides dedicated controls, validation, and persistent records for completing them.
CV evidence confirms that text occurs in the CV; it does not independently verify qualifications or employment.

## Product screenshots

### Overview

![CareerGap overview with the sample readiness arc](docs/design/screenshots/brand-1280.png)

### Evidence and improvement plan

| CV evidence review | 14-day improvement plan |
| --- | --- |
| [![CV evidence review with supporting snippets](docs/design/screenshots/matching-1280.png)](docs/design/screenshots/matching-1280.png) | [![Budgeted roadmap with resources and deliverables](docs/design/screenshots/roadmap-1280.png)](docs/design/screenshots/roadmap-1280.png) |

<details>
<summary>Mobile previews</summary>

<img src="docs/design/screenshots/brand-360.png" alt="CareerGap overview on mobile" width="260"> <img src="docs/design/screenshots/readiness-360.png" alt="Readiness and evidence on mobile" width="260">

</details>

[Browse all screenshots](docs/design/screenshots/).

## Local setup

Use Node.js 22.13 or later and pnpm 10. The repository pins pnpm 10.34.9.

```powershell
corepack enable
pnpm install
Copy-Item .env.example .env.local
```

Set these server variables in `.env.local`:

```dotenv
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```

`GEMINI_MODEL` is optional. The shown model is the current code default.
Use a model available to your Gemini account.
Keep `.env.local` private. Never add a public prefix to the key.

```powershell
pnpm dev --hostname 127.0.0.1 --port 3122
```

Open <http://127.0.0.1:3122>.
“Try example” opens the static sample without an API key.
Live analysis requires the key and Gemini network access.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start development |
| `pnpm typecheck` | Generate route types and check TypeScript |
| `pnpm lint` | Check source and tests |
| `pnpm test` | Run Vitest tests |
| `pnpm build` | Build the production application |
| `pnpm start --hostname 127.0.0.1 --port 3122` | Preview the completed production build |
| `pnpm exec playwright install chromium` | Install the test browser |
| `pnpm test:e2e` | Run Playwright at 360px and 1280px |

Playwright starts a development server on port 3122 when needed.
Set `PLAYWRIGHT_BASE_URL` to test an existing server.
Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` when using an existing Chromium executable.

## Routes and processing

| Route | Purpose |
| --- | --- |
| `/` | Introduction and sample entry |
| `/analyze` | CV, job description, and daily study budget |
| `/report` | Sample report |
| `/reports` | Saved reports |
| `/profile` | Private skill evidence history and projects |
| `POST /api/import-job` | Import requirements from an accessible public job page |
| `/reports?id=<id>` | One locally saved report |
| `POST /api/extract` | Extract job requirements |
| `POST /api/match` | Match and verify CV evidence |
| `POST /api/roadmap` | Generate the 14-day plan |

CV text accepts 200–12,000 characters. Job text accepts 1–12,000 characters.
Zod validates inputs and AI responses. The server retries invalid generation once.
Code verifies CV snippets and computes scores, recommendations, and gap priorities.
Corrections recompute locally and show as self-reported.

Explore the interactive [pipeline](docs/diagrams/pipeline.html) and [scoring](docs/diagrams/scoring.html) diagrams.
See the [product requirements](docs/PRD.md) and [submission guide](docs/submission.md).

## Privacy and operational limits

Live extraction sends the job description to Gemini through the server.
Matching sends the CV and requirements. Gemini is primary; Groq can receive these inputs when fallback is needed.
Public job-page cleanup and roadmap scheduling run in code. They make no AI generation requests.
The application does not log CV or job text.
Optional Google accounts store private skill evidence profiles in Firebase. Saved reports and original PDFs stay local unless you explicitly enable account sync.

Saved reports include CV text, job text, evidence, corrections, and roadmap progress.
They remain in this browser's LocalStorage under `careergap.reports.v1`. With account sync enabled, they are also stored in your private Firebase profile and sync on sign-in.
Use “Delete saved reports” to remove local and enabled account copies. Browser storage can fail or be cleared.
Print report opens the browser print dialog. Download PDF report generates a paginated PDF locally with current corrections and progress.

The server temporarily caches validated results by an input hash for 15 minutes, with at most 100 entries.
Each API stage permits 10 requests per IP per minute, with at most 2,000 active rate buckets.
These controls use process memory. Restarts clear them; separate instances do not share them.
IP identification depends on trusted proxy headers. These limits are not a distributed abuse-control service.
Gemini and Groq process submitted data under their applicable terms.

The current production target is https://gaploom.online. Cloudflare Workers deployment and DNS cutover are not yet verified.

## Cloudflare Workers deployment

This app uses server-rendered pages and API routes. Deploy it to Cloudflare Workers with vinext, not as a static Pages export.

Run the app locally with `pnpm run dev:vinext`. Build it with `pnpm run build:vinext`, then preview the Worker with `pnpm run start:vinext`.

The Worker enables `nodejs_compat` so server routes can read configured variables and secrets.

Cloudflare separates Workers Builds secrets from Worker runtime secrets. Add both Firebase values as **Build secrets** under `career-gap` → Settings → Build → Build variables and secrets. The deploy command needs them in its CI environment.

- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`

Also add both as **Worker Secrets** under Settings → Variables and Secrets for runtime access. Select **Secret**, not **Variable**.
Use the Firebase service-account credentials for the configured project. Add them for each deployed environment. Never commit or share the private key.
Store `GEMINI_API_KEY`, `GROQ_API_KEY`, `UPSTASH_REDIS_REST_TOKEN`, and `CACHE_ENCRYPTION_KEY` as Worker Secrets. Public Firebase config and model names can remain variables.
Set every `NEXT_PUBLIC_FIREBASE_*` value at build time. Connect `gaploom.online` to the Worker only after the complete workflow passes locally.

Do not run `pnpm run deploy:vinext` until local end-to-end checks pass. No Cloudflare login, deployment, or DNS change has been performed by this repository change.

## Recover an unfinished analysis

Inputs and completed analysis stages stay in browser storage under `careergap.analysis-draft.v1`.
Navigation and reload restore evidence corrections, the roadmap, and completed task checkboxes.
Choose **Start over** above the analysis form to clear the current draft.
Saved reports and PDF CVs remain separately managed. Pending requests stop when leaving the page.

## PDF CV import

The Your CV panel accepts a text-based PDF. Extraction runs locally with PDF.js and same-origin worker assets.
Review and edit the preview, then choose Use extracted text to replace the CV field.
Limits are 5 MB, 20 pages, and 12,000 extracted characters. Scanned PDFs require OCR outside this app.
For password-protected PDFs, use an unlocked copy or paste the text.
Installation, development, and production builds prepare the PDF worker, character maps, and fonts automatically.
The raw PDF is never sent to an AI provider. Analysis sends the confirmed text through the existing Gemini matching route. Original PDFs are uploaded to Firebase Storage only after you explicitly enable account sync.

## Reuse uploaded CVs

After Use extracted text, the PDF and confirmed text are remembered in this browser's IndexedDB. Account sync can copy them to your Firebase profile after one-time consent.
On the analysis page, choose a Previous PDF CV and select Load selected CV.
Review the saved text, then confirm it for the current job. Identical PDF files share one entry.
Remove saved CV deletes the selected local PDF and its account copy when sync is enabled. Manage saved reports separately on the reports page.
PDFs uploaded before this feature must be uploaded once to enter the library.


## Job-link import and skill profile

On /analyze, choose Import job link and enter a public job listing URL.
Review the imported requirements before extraction. Existing text needs confirmation before replacement.
Blocked, login-required, and LinkedIn pages offer paste instructions. Multi-job pages require a specific listing.
The server fetches public HTML without browser cookies or script execution.
The importer excludes marketing and unrelated page content. It preserves source requirements and eligibility thresholds.

Google sign-in is optional. Guests can still analyze, save local reports, and reuse local PDFs.
Choose Add to skill profile on a report, select evidence, and explicitly save it.
Visit /profile to search skill history and manage project notes or links.
Found in CV means the snippet occurs in submitted CV text. It does not certify proficiency.
Project notes and user corrections are self-reported. Profile evidence never changes current readiness scores.
Selected evidence and projects sync to your profile. Saved reports and PDF CVs sync only after explicit consent; drafts never sync. Account sync supports up to 10 PDFs or 50 MB total, with a 5 MB per-file limit.
Clearing the cloud profile and account deletion remove cloud reports, PDFs, evidence, and projects. Local browser data remains separately managed.

### Firebase setup

Create a Firebase project, enable Google Authentication, create a Cloud Firestore database, and enable Firebase Storage.
Add localhost, your chosen local development host, and gaploom.online to Firebase authorized authentication domains.
Google popup errors include recovery instructions. Allow popups and site storage when signing in.
Use the web app configuration for the client. Keep service-account credentials server-only in .env.local.

```dotenv
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=your-service-account-email
FIREBASE_PRIVATE_KEY="your-private-key-with-escaped-newlines"
```

Cloudflare Worker deployments require both server credentials. Set `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` as Worker secrets. Application Default Credentials are not available in Workers.
Deploy `firestore.rules` and `storage.rules` before using real cloud data. Firestore rules deny direct client access. Storage rules restrict each user to ten 5 MB PDF slots. When prompted, allow Cloud Storage to check Firestore consent and upload reservations.
Configure bucket CORS for `https://gaploom.online` and local development with `gsutil cors set storage.cors.json gs://your-storage-bucket`.
All profile access passes through authenticated server endpoints, which enforce ownership and validate submitted data. `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` is a public build-time setting; never expose service-account credentials.

For local emulator development, use a demo project and no production credentials:

```dotenv
FIREBASE_PROJECT_ID=demo-careergap
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=demo-careergap.appspot.com
NEXT_PUBLIC_FIREBASE_STORAGE_EMULATOR_URL=http://127.0.0.1:9199
```

Start the Auth, Firestore, and Storage emulators with Firebase CLI using the repository firebase.json configuration.
Emulators require their runtime dependencies, including Java for Firestore.
Never set emulator variables in production. Live Google sign-in requires real Firebase configuration.
See the interactive [job import and profile flow](docs/diagrams/job-import-profile.html).

Client Firebase variables:

```dotenv
NEXT_PUBLIC_FIREBASE_API_KEY=your-web-app-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-web-app-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-storage-bucket-name
# Local emulator only:
# NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL=http://127.0.0.1:9099
# NEXT_PUBLIC_FIREBASE_STORAGE_EMULATOR_URL=http://127.0.0.1:9199
```

Use demo-careergap for both client and server project IDs when running emulators.
Firebase web configuration identifies the project. Admin credentials remain private and must never use NEXT_PUBLIC prefixes.

## Two-stage AI and shared caching

Only requirement interpretation and contextual CV evidence matching use AI.
The roadmap uses deterministic templates and catalog resources within the daily budget.
Gemini remains primary. Groq defaults to `openai/gpt-oss-120b` as the structured-output fallback.
Fallback improves availability when one provider is overloaded. Both providers can still become unavailable.

Set server-only `GROQ_API_KEY` in `.env.local`. `GROQ_MODEL` can override the fallback model.
For shared caching, configure `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and `CACHE_ENCRYPTION_KEY`.
Generate the encryption key with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
Keep all values private. The example file contains variable names only.

Redis stores encrypted, short-lived results and coordinates duplicate requests across instances.
Cached payloads expire after 15 minutes. Local fallback operates when shared caching is unconfigured.
The shared namespace keeps at most 100 cached results. Duplicate waiters stop after 50 seconds with a retry response.
Redis failure before acquiring a lease falls back to local generation. Failure while waiting returns a retry response.
Concurrency and generation-start limits remain per instance. Shared caching does not create a global spending limit.
Provider and Redis integration remain unverified until their credentials are configured and live checks pass.

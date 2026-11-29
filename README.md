# CareerGap

CareerGap compares CV evidence with job requirements for Pakistani students and fresh graduates.
It shows verified snippets, readiness, priority gaps, and a 14-day learning plan.
The readiness score is a heuristic, not an ATS score or hiring probability.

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
| `/reports?id=<id>` | One locally saved report |
| `POST /api/extract` | Extract job requirements |
| `POST /api/match` | Match and verify CV evidence |
| `POST /api/roadmap` | Generate the 14-day plan |

CV and job fields accept 200–12,000 characters each.
Zod validates inputs and AI responses. The server retries invalid generation once.
Code verifies CV snippets and computes scores, recommendations, and gap priorities.
Corrections recompute locally and show as self-reported.

Explore the interactive [pipeline](docs/diagrams/pipeline.html) and [scoring](docs/diagrams/scoring.html) diagrams.
See the [product requirements](docs/PRD.md) and [submission guide](docs/submission.md).

## Privacy and operational limits

Live extraction sends the job description to Gemini through the server.
Matching sends the CV and requirements. Roadmap generation sends gaps and the study budget.
The application does not log CV or job text.
It has no accounts or database.

Saved reports include CV text, job text, evidence, corrections, and roadmap progress.
They remain in this browser's LocalStorage under `careergap.reports.v1`.
Use “Delete saved reports” to remove them. Browser storage can fail or be cleared.
Print report opens the browser print dialog. Download PDF report generates a paginated PDF locally with current corrections and progress.

The server temporarily caches validated results by an input hash for 15 minutes, with at most 100 entries.
Each API stage permits 10 requests per IP per minute, with at most 2,000 active rate buckets.
These controls use process memory. Restarts clear them; separate instances do not share them.
IP identification depends on trusted proxy headers. These limits are not a distributed abuse-control service.
Gemini processes submitted data under the provider's applicable terms.

Deployment remains deferred until the complete product passes local end-to-end checks.

## PDF CV import

The Your CV panel accepts a text-based PDF. Extraction runs locally with PDF.js and same-origin worker assets.
Review and edit the preview, then choose Use extracted text to replace the CV field.
Limits are 5 MB, 20 pages, and 12,000 extracted characters. Scanned PDFs require OCR outside this app.
For password-protected PDFs, use an unlocked copy or paste the text.
Installation, development, and production builds prepare the PDF worker, character maps, and fonts automatically.
The raw PDF is not uploaded. Analysis sends the confirmed text through the existing Gemini matching route.

## Reuse uploaded CVs

After Use extracted text, the PDF and confirmed text are remembered in this browser's IndexedDB.
On the analysis page, choose a Previous PDF CV and select Load selected CV.
Review the saved text, then confirm it for the current job. Identical PDF files share one entry.
Remove saved CV deletes the selected PDF from this browser. Manage saved reports separately on the reports page.
PDFs uploaded before this feature must be uploaded once to enter the library.

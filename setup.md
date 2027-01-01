# Setup and Operations Guide

Details moved from the README. Quick start is in the main README.

## Routes

| Route | Purpose |
|---|---|
| `/` | Introduction and sample entry |
| `/analyze` | CV, job description, and daily study budget |
| `/report` | Sample report |
| `/reports` | Saved reports (`/reports?id=<id>` for one report) |
| `/profile` | Optional skill evidence profile |
| `POST /api/extract` | Extract job requirements |
| `POST /api/match` | Match and verify CV evidence |
| `POST /api/roadmap` | Generate the 14-day plan |

Playwright starts a dev server on port 3122 when needed. Set `PLAYWRIGHT_BASE_URL` to test an existing server. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to use an existing Chromium. Install the test browser with `pnpm exec playwright install chromium`.

## Input limits and processing

CV text accepts 200–12,000 characters. Job text accepts 1–12,000 characters. Zod validates inputs and AI responses. The server retries invalid generation once. Code verifies CV snippets and computes scores, recommendations, and gap priorities. Corrections recompute locally and show as self-reported.

## Storage, cache, and rate limits

- Saved reports include CV text, job text, evidence, corrections, and roadmap progress. They stay in this browser's LocalStorage under `careergap.reports.v1`; after explicit account-sync consent they are also stored in the user's private Firebase profile.
- The server caches validated results by input hash for 15 minutes, with at most 100 entries.
- Each API stage allows 10 requests per IP per minute, with at most 2,000 active rate buckets.
- These controls use process memory. Restarts clear them. Separate instances do not share them. IP detection depends on trusted proxy headers.

## PDF CV import

The Your CV panel accepts text-based PDFs. PDF.js extracts text locally with same-origin worker assets. Limits: 5 MB, 20 pages, 12,000 extracted characters. Review the preview, then choose Use extracted text. The raw PDF is never sent to an AI provider. It is uploaded to Firebase Storage only after explicit account-sync consent.

After confirmation, the PDF and text are saved in this browser's IndexedDB. If sync is enabled, saved PDFs and reports sync across sign-ins. The account limit is 10 PDFs or 50 MB total, with 5 MB per file. On `/analyze`, choose a previous PDF CV and select Load selected CV. Identical files share one entry. Remove saved CV deletes local and synced copies. Scanned PDFs need OCR. Password-protected PDFs need an unlocked copy.
The browser records which account owns each synced item. Items linked to another account are excluded from import.

## Job-link import

On `/analyze`, choose Import job link and enter a public listing URL. Review the imported requirements before extraction. The server fetches public HTML without cookies or script execution. It excludes marketing and unrelated content, and keeps source requirements and eligibility thresholds. Blocked, login-required, and LinkedIn pages show paste instructions. Multi-job pages need a specific listing.

## Skill profile (optional)

Google sign-in is optional. Guests can still analyze, save local reports, and reuse local PDFs. On a report, choose Add to skill profile, select evidence, and save it. Visit `/profile` to search history and manage project notes or links.

"Found in CV" means the snippet appears in the submitted CV text. It does not certify proficiency. Project notes and corrections are self-reported. Profile evidence never changes current readiness scores. Selected evidence and projects sync to the profile. Saved reports and PDFs sync only with separate explicit consent; drafts remain local. Profile clearing and account deletion remove cloud records and stored PDFs.

## Firebase setup

1. Create a Firebase project. Enable Google Authentication. Create a Cloud Firestore database and enable Firebase Storage.
2. Add `localhost` and your dev host to authorized authentication domains.
3. Set client variables (web app configuration):

```dotenv
NEXT_PUBLIC_FIREBASE_API_KEY=your-web-app-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-web-app-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-storage-bucket-name
```

4. Set server credentials (never use a `NEXT_PUBLIC` prefix):

```dotenv
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=your-service-account-email
FIREBASE_PRIVATE_KEY="your-private-key-with-escaped-newlines"
```

Deploy `firestore.rules` and `storage.rules` before using real data. Firestore rules deny direct client access; Storage rules limit users to ten owner-only PDF slots of up to 5 MB each. When prompted, allow Cloud Storage to check Firestore consent and upload reservations. Configure bucket CORS with `gsutil cors set storage.cors.json gs://your-storage-bucket`. All profile access goes through authenticated server endpoints that enforce ownership and validate submitted data.

### Local emulators

Use a demo project and no production credentials. Never set emulator variables in production. The Firestore emulator needs Java.

```dotenv
FIREBASE_PROJECT_ID=demo-careergap
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=demo-careergap.appspot.com
NEXT_PUBLIC_FIREBASE_STORAGE_EMULATOR_URL=http://127.0.0.1:9199
NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-careergap
NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL=http://127.0.0.1:9099
```

Start the emulators with the Firebase CLI and the repository `firebase.json`.
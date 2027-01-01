# Submission guide

## Artifacts

- [README](../README.md): setup, commands, routes, privacy, and operational limits.
- [Product requirements](PRD.md): scope and acceptance criteria.
- [Pipeline diagram](diagrams/pipeline.html): interactive stage details.
- [Scoring diagram](diagrams/scoring.html): interactive scoring details.
- [Screenshots](design/screenshots/): mobile 360px and desktop 1280px captures.
- [Demo recording](demo/careergap-demo.webm): 35-second silent recording with fictional inputs and live Gemini responses.

The recording shows extraction, matching, roadmap generation, task completion, saving, and reopening. The first and final frames were checked.
Screenshots include landing, input, extraction, evidence, readiness, roadmap, and saved-report states.

## Demo outline

The core recording covers live fictional extraction, matching, roadmap generation, task completion, and saving and reopening a report.
Use the extended outline below for a three-to-five-minute presentation. Use fictional CV data.

1. Open `http://127.0.0.1:3122` and explain the evidence-based purpose.
2. Select “Try example” and show the sample report without an API call.
3. Explain readiness, coverage, eligibility warnings, and the recommendation.
4. Inspect a verified CV snippet and explain Missing versus Unknown.
5. Correct a status. Show the self-reported label and immediate score update.
6. Show ranked gaps, free resources, portfolio deliverables, and Day 14's CV update.
7. Mark a roadmap task complete. Save and reopen the report.
8. Open print preview and demonstrate PDF export.
9. Delete saved reports and explain local storage plus optional account sync.
10. Demonstrate live analysis with fictional inputs when Gemini is configured.
11. Show the retry and sample fallback when the service fails.

Show actual processing stages during live analysis. Do not describe sample output as a live Gemini response.
State that readiness is not an ATS score or hiring probability.

## Student testing protocol

Status: **Pending. No student testing results are claimed.**

Recruit three to five Pakistani students or fresh graduates. Ask for consent before collecting feedback.
Use fictional inputs, or let participants remove personal details before analysis.
Do not retain CV text, contact details, or recordings without separate consent.

Give each participant these tasks without explaining the interface first:

1. Start an example analysis and explain the score and coverage.
2. Find evidence for one matched requirement.
3. Identify an uncertain assessment and correct its status.
4. Find the highest-priority learning gap and its portfolio deliverable.
5. Explain the daily budget and Day 14 task.
6. Save, reopen, print, and delete a report.

Record completion, confusion, and approximate duration. Record participant statements without identifying details.
Ask whether this problem occurs during applications.
Ask whether evidence improves trust compared with a generic score.
Ask whether the roadmap contains a useful next action.
Ask whether the recommendation discourages applying.

| Participant | Tasks completed | Main confusion | Evidence trust | Roadmap usefulness | Follow-up |
| --- | --- | --- | --- | --- | --- |
| P1 | | | | | |
| P2 | | | | | |
| P3 | | | | | |
| P4, optional | | | | | |
| P5, optional | | | | | |

Leave cells blank until testing occurs. Separate observed behavior from participant opinions.
Summarize findings only after sessions. Link fixes to observed issues and repeat affected tasks.

## Release status

The current production target is https://gaploom.online on Cloudflare Workers. Deployment and DNS cutover are not verified.
Firebase authorization, draft retention, branding, and browser icon checks refer to the prior deployment and local work.
The orchestrator records final checks and outstanding work in `progress.md`.

## Final submission checklist — 2026-11-30

| Item | Status |
|---|---|
| Public deployment | Pending: connect gaploom.online to Cloudflare Workers and verify public routes |
| CV/JD extraction, evidence, corrections, scoring, roadmap | Covered by automated workflow checks |
| Save/reopen/delete and PDF download | Covered by browser checks |
| README, screenshots, interactive diagrams | Present |
| Demo recording | Present: docs/demo/careergap-demo.webm |
| Production Google sign-in | Add gaploom.online to Firebase authorized domains and verify Google login |
| Unfinished analysis retention | Navigation and reload checks pass; explicit Start over clears draft |
| Three to five student feedback sessions | Pending; do not claim completion |
| Final submission form and required video length | Check organizer requirements before submission |

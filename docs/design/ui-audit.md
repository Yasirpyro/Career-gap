# CareerGap UI audit

## Scope and integrity

Reviewed the existing Analysis, Sample report, live report, Saved reports, and Skill profile interfaces against the PRD. Compared the two original design references and existing 360px and 1280px captures. Reviewed the Bencho, Inspora, and MotionSites tabs in Chrome.

**Integrity verdict: Pass with drift.** The teal palette, readiness arc, and evidence snippets give CareerGap a coherent identity. The sample report uses a separate score component. Shared interface styles repeat raw colors and the design document still opens with earlier vermilion guidance.

## Audit score

| Dimension | Score | Evidence |
|---|---:|---|
| Accessibility | 2/4 | Labels, focus indicators, and live status exist. Empty input boundaries have low contrast. |
| Performance | 3/4 | PDF processing loads on demand. The report imports account controls through a static dependency. This rating is based on source inspection. |
| Theming | 2/4 | Brand and chart tokens exist. Navigation, borders, and text still use repeated literal colors. |
| Responsive design | 3/4 | Recent captures show working layouts at the required widths. Stacked navigation and introductory controls delay the first mobile input. |
| Implementation integrity | 2/4 | The core identity is coherent. Sample and live scoring displays diverge, and token guidance has drifted. |
| **Total** | **12/20** | **Acceptable. Prioritize task clarity and consistency.** |

The score is a design audit estimate. It does not certify accessibility conformance. No blocking issue was identified in the reviewed scope.

Fresh Chromium checks found no horizontal overflow on Analysis or Sample report at 360px, 768px, and 1280px. The detector flagged Inter as common. Treat that as a style warning because Inter was chosen for body readability. Full assistive-technology and performance testing were outside this pass.

## Findings

| Priority | Finding | Recommended refinement |
|---|---|---|
| P1 | Empty field outlines use #d2d4ce against white, about 1.5:1. On white cards, this border identifies the field. See src/styles/globals.css around line 222. | Use an input-specific border token that reaches 3:1 against adjacent surfaces. Retain visible focus and error states. |
| P2 | On mobile, navigation, intro, reset, example, and help precede the CV field. Chromium placed the CV textarea 787px from the top at 360px, versus 519px at 1280px. See src/components/input-form.tsx around line 250. | Compact navigation and group secondary controls. Show Start over when a draft exists. Keep examples and privacy guidance discoverable. |
| P2 | The sample report uses ScoreRing. Live reports use ReadinessArc. See src/app/(pages)/report/page.tsx around line 30 and src/components/readiness-dashboard.tsx around line 62. | Present the same score, coverage, and matched counts in sample and live reports. Give the formula an expandable explanation near the number. |
| P2 | Save, download, and profile actions appear before the live readiness dashboard. See src/components/evidence-review.tsx around line 329. | Lead with recommendation and evidence coverage. Keep report actions together, then provide direct links to evidence and the roadmap. |
| P2 | Raw palette values recur in screens.module.css and globals.css. The design specification retains old accent guidance near its start. | Document current teal tokens and replace repeated values for text, borders, and interaction surfaces. |
| P3 | Firebase account controls enter the analysis import graph through SaveProfileEvidence. See src/components/evidence-review.tsx and src/components/save-profile-evidence.tsx. | Measure transferred JavaScript before optimizing. If material, load account controls when the evidence save panel opens. |

## Inspiration to adapt

- [Bencho](https://bencho.dev/blocks) shows step-player and checklist patterns. Apply that clarity to real analysis stages and the existing roadmap checkboxes.
- [Inspora](https://www.inspora.design/websites) is a reference for landing-page composition. Use one large product preview with an evidence snippet beside the readiness arc.
- [MotionSites](https://motionsites.ai/dashboards) offers dashboard layouts to compare. Use a quiet grid for the recommendation, evidence coverage, and first next step.

## Recommended sequence

1. **Accessibility and mobile entry.** Strengthen field boundaries, compact the header, and bring the CV field closer to the top.
2. **Report hierarchy.** Unify sample and live results. Give the score a short explanation and give users a clear route to evidence or the first gap.
3. **Workflow states.** Refine draft recovery, loading, save feedback, and roadmap completion. Verify keyboard use and reduced motion.
4. **Brand polish.** Document current tokens and refine the landing page once the working screens are coherent.

## Refinement completion review — 2026-12-14

The first pass resolved field visibility, mobile entry, report consistency, and score explanation.
The completion pass adds restored-draft feedback, save-state protection, useful empty-state actions, and error recovery.
Shared styles now use semantic foreground, surface, border, and brand tokens.
The landing page leads from the readiness arc to a larger evidence example and a compact next-step panel.
Current typography and teal branding remain the visual authority.

The common-font detector warning is retained as an accepted readability choice.
Real-user usability sessions remain open in Sprint 6.

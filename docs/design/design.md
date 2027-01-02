# CareerGap design specification

## Visual authority

Both supplied references define this system.

- `ref-designs/original-3b5017d442eb4884fc29f86aa32763d9.jpg` defines desktop spacing, typography, navigation, and cards.
- `ref-designs/Screenshot 2026-11-29 005602.png` defines the complete dashboard composition and score rings.

Preserve the reference composition. Replace all source brands, claims, and recruitment content with CareerGap content.
The photographed tablet and hands are presentation context. Do not reproduce them inside the application.

## Direction contract

THESIS: CareerGap shows the evidence behind career readiness in the reference's spacious, light dashboard.
OWN-WORLD: Pale gray canvas, near-black lettering, white cards, teal controls, thin rules, and rounded navigation.
STORY: Read the promise, supply two documents, then inspect evidence and improvement steps.
FIRST VIEWPORT: Navigation sits above a left promise and right readiness visualization. Sample evidence appears below.
FORM: seed: none (pinned). User instruction: "Copy the layout, spacing, type scale, colors, component style, and interaction exactly."
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

The project requires this specification at `docs/design/design.md`. Do not create a competing root specification.
The Impeccable launcher failed because its engine cache was unavailable. Apply manual reference measurement and visual review.

## Tokens

| Role | Value |
|---|---|
| Canvas | `#f0f4f3` |
| Card | `#ffffff` |
| Secondary surface | `#e5e5e1` |
| Text | `#171817` |
| Secondary text | `#60635e` |
| Rule | `#d2d4ce` |
| Accent | `#0f766e` |
| Accent hover | `#115e59` |
| Accent tint | `#e1ebe8` |
| Field boundary | `#7c8b86` |
| Matched | `#376447` on `#eaf1e9` |
| Weak | `#79551d` on `#f7edda` |
| Missing | `#9e3828` on `#fbe6df` |
| Unknown | `#60635e` on `#eeeeeb` |

Accent is the single brand color. Status colors communicate evidence, never decoration.
Use teal for primary actions and chart strokes. Use white text on primary buttons.

Use a locally served geometric sans if available. Prefer the supplied application font over external font requests.
Avenir Next, Century Gothic, and the system sans stack provide resilient fallbacks.
Hero: 64px desktop, 44px mobile, weight 400, line-height 1.02, tracking -0.04em.
Page heading: 42px desktop, 34px mobile. Section heading: 25px. Body: locally served Inter, 16px, line-height 1.6.
Small metadata: 14px. Table text: 14px. Score: 56px. Numerals use tabular figures.

Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 80px.
Cards use 16px radii. Large report summaries use 20px. Small fields use 12px.
Navigation and compact controls use full pills. Cards use a border or a shadow, never both.
Default cards have no shadow. A floating control may use `0 8px 24px #1718170d`.

## Grid and shell

At 1280px, use a centered 1200px shell with 40px side gutters.
Use a 52px left rail, 32px rail gap, and the remaining width for content.
Header height is 88px. Keep brand left and centered pill navigation within the content area.
Active navigation uses a slightly darker gray pill. A white action pill sits at the far right.
Use Lucide icons, 18px, stroke width 1.7. Rail controls need accessible labels.
The main canvas remains gray. White surfaces must represent data or editable input.

Below 768px, hide the rail. Use 20px gutters and a compact header.
Keep navigation visible as short text controls. Stack all major columns.
At 360px, primary actions span the content width. No horizontal page scrolling is allowed.
Evidence can become stacked rows. Retain labels, evidence, and correction controls.

## Components

Buttons: 44px minimum height, 18px horizontal padding, pill radius, 14px medium text.
Primary buttons use accessible dark vermilion. Secondary buttons use white or transparent surfaces.
Links need visible hover feedback. Keyboard focus uses a 2px dark-accent outline with 3px offset.
Fields: white surface, 1px rule, 12px radius, 16px padding, 15px text.
Textareas have a 320px desktop minimum height and 240px mobile minimum height.
Place labels above fields. Put counts and guidance below each field.
Validation text names the issue and remedy. Never communicate errors through color alone.

Cards: 24px padding, 16px radius, white background. Separate internal rows through spacing or thin rules.
Status badges: 12px text, 6px vertical and 10px horizontal padding, pill radius, explicit status text.
Score rings: thin tracks, clear percentage, and a written score label. Use real sample data only.
Evidence quotations: readable body text on a subtle gray surface. Do not imply missing evidence exists.
Tables: generous 16px vertical cells, muted header, thin separators, aligned status and action columns.
Roadmap: full-width ruled rows with day, task, duration, deliverable, resources, and a labeled checkbox.

## Landing — Persuade

Reference: `original-3b5017d442eb4884fc29f86aa32763d9.jpg`.
Use a 52/48 hero split with a 48px gap. Begin content roughly 60px below navigation.
Left: large two-line promise, short supporting paragraph, primary Start action, secondary Try example action.
Right: evidence-readiness graphic drawn from the sample report. Label it as a sample.
The reference's arcs can become a genuine score visualization. Never invent market statistics or testimonials.
Below: three compact sequential steps on the gray canvas, followed by a white sample-report preview.
Keep the page limited to the promise, three steps, and sample preview.

## Input — Operate

References: both files. Inherit navigation, white panels, spacing, and large lightweight headings.
Use heading and brief instruction, then two equal input panels with a 24px gutter.
Name panels Your CV and Target Job. Each needs a persistent label and character counter.
Put Try example near the heading. Put hours per day and Analyze My Fit below the panels.
Show privacy text beside the submission area: CV and job text go to Gemini. Saved reports sync across devices only after explicit consent; original PDF files and drafts stay in this browser.
Disable analysis until both fields contain 200–12,000 characters. Explain limits before submission.
Processing shows the four actual stage names. Avoid invented percentages and countdowns.
Errors offer retry and View sample report. Empty states explain the next action.

## Sample report — Operate

Reference: `Screenshot 2026-11-29 005602.png` for rings and horizontal cards.
Top: report title and sample label, export action, then readiness summary and recommendation.
Show score, required score, preferred score, status counts, and coverage together.
Use the exact coverage sentence: Based on N of M requirements. K unknown.
State: This is an evidence-readiness estimate, not an ATS score or hiring probability.
Put mandatory eligibility warnings directly below the summary. Use a full tinted panel.
Next: full-width evidence table, including all four statuses and source labels.
Self-reported corrections must carry the visible self-reported badge.
Then show ranked gaps, the 14-day roadmap, and free resources.
Place Delete saved reports with report management actions. Never hide this control in a menu.
Print removes navigation and buttons. Preserve scores, coverage, warnings, evidence, and roadmap.

## Interaction and review

Use 160ms color and border transitions. Avoid entrance effects on task screens.
Honor reduced motion. Maintain visible keyboard focus and 44px action targets.
Review landing, input, and report at 1280px and 360px after implementation.
Compare shell, hero proportions, type weight, card radius, and spacing with both reference files.
Record differences and remaining issues in the review report.

## Sprint 0 visual review — 2026-11-29

Reviewed all six screenshots independently at their native capture widths.
Compared each screen with both reference files and this specification.

| Capture | Finding |
|---|---|
| `screenshots/landing-1280.png` | Canvas, navigation, rail, geometric lettering, arcs, and card row preserve the reference style. |
| `screenshots/landing-360.png` | Clean stacking. Actions fit the viewport. Labels and arc annotations remain visible. |
| `screenshots/input-1280.png` | Balanced input panels, generous spacing, and consistent pill actions. |
| `screenshots/input-360.png` | Fields, counters, privacy notice, and submission area fit without visible clipping. |
| `screenshots/report-1280.png` | Clear summary, eligibility panel, evidence columns, gaps, and roadmap hierarchy. |
| `screenshots/report-360.png` | Evidence rows stack correctly. Recommendation and coverage remain readable. |

Material finding: captured score rings show approximately 75% stroke beside 49% labels.
Frontend subsequently replaced the fixed border with a score-driven conic gradient.
Fresh landing and report captures must verify that correction.

The desktop hero occupies three lines in the reviewed capture. The reference uses two lines.
Frontend subsequently removed the heading width constraint. Fresh desktop captures must verify that correction.

Other visual differences are acceptable product adaptations.
The orange arc is stronger than the reference's pale upper arc.
The hero carries two actions instead of source-platform icons.
Mobile navigation and cards stack because the references only show desktop layouts.
The report extends the card vocabulary into evidence and roadmap sections required by the PRD.

Small helper text ranges from 9px to 12px. Increase important instructions to 12px during later accessibility polish.
The report shell omits corrections, export, deletion, and completion checkboxes. These remain later sprint tasks.
Sample-only notices clearly disclose the current foundation scope.

Verdict: reference style is preserved. Final acceptance requires fresh captures of the two frontend corrections.
This review does not certify interactive behavior or all accessibility requirements.

Checks: typecheck passed. Lint passed. Vitest passed: one file, four tests.
Commands used `.tools/node_modules/.bin/pnpm.cmd`.

### Final correction review

Reviewed fresh production landing and report captures at 1280px and 360px.
Both listed corrections are resolved.
The landing heading now uses two lines at both widths without clipping.
Each 49% ring now paints approximately half its circumference.
Source confirms the same score drives the label and `--readiness` gradient stop.
Source also confirms the hero heading no longer has a restrictive maximum width.

Final acceptance: ship the Sprint 0 visual foundation.
This verdict covers reference fidelity and the two corrected findings.
Later-sprint functionality and the recorded small-text recommendation remain outside this acceptance.

## Sprint 1 extraction states

Mode: Operate. References remain both supplied images and the approved input captures.
Preserve the current shell, two input panels, typography, spacing, and pill controls.
Replace the foundation notice with a concise explanation of extraction scope.
The primary action reads Extract job requirements. Its pending label reads Extracting job requirements.

### Processing

Place one inline status region below the form actions.
Use a 16px Lucide spinner and 14px text. Set `role=status` and `aria-live=polite`.
Show only Extracting job requirements during this sprint.
Do not show percentages, countdowns, matching, scoring, or roadmap stages that have not run.
Prevent duplicate submission. Respect reduced motion and retain a readable static pending label.

### Successful extraction

Append one white result panel below the form. Use 24px padding and a 16px radius.
Title it Job requirements. Show the total count as ordinary supporting text.
Group results under Required and Preferred headings. Hide an empty group or state that none were found.
Use ruled rows rather than nested cards.
Each row shows the requirement name, description, category, importance, and eligibility flag.
Use 16px medium names, 14px descriptions, and 12px metadata.
Use explicit Required, Preferred, and Eligibility text in compact badges.
Explain eligibility as a qualification to check. Do not imply the user meets it.
Do not show a readiness score before CV matching.
Keep entered text available for review and a new extraction.
Announce successful completion through the same live region.

### Errors

Show a full tinted panel below the form actions: background `#fbe6df`, text `#9e3828`.
Use a clear error title, specific recovery text, Retry, and View sample report.
Actions retain 44px minimum height. Do not clear pasted input.
Field errors stay beside their fields. Connect them through `aria-describedby`.
Missing requirements must produce an error, never a zero score or blank result panel.
Rate-limit copy must explain that the user can retry later. Do not invent a wait time.
Timeout and service errors must preserve the same recovery controls.

### Mobile and privacy

At 360px, preserve 20px page gutters and stack action buttons and result metadata.
Helper text must be at least 12px for these new states.
Long requirement names must wrap without pushing badges outside the viewport.
During extraction, only job text goes to Gemini. CV text stays in the browser until matching exists.
Privacy copy must describe the implemented behavior.

Review pending: extraction processing, successful results, and error captures at 360px and 1280px.

### Sprint 1 visual review — 2026-11-29

Reviewed all six production captures from the simulated upstream-provider scenarios.

| Captures | Assessment |
|---|---|
| `extraction-loading-360.png`, `extraction-loading-1280.png` | Actual stage name, inline spinner, disabled submission, retained input, and accurate privacy copy are visible. |
| `extraction-requirements-360.png`, `extraction-requirements-1280.png` | White result panel, grouped ruled rows, counts, category labels, and eligibility badges match the specification. |
| `extraction-error-360.png`, `extraction-error-1280.png` | Tinted full panel, specific recovery text, Retry, and sample fallback remain clear. Mobile actions stack correctly. |

All states preserve the reference canvas, type, navigation, white panels, and pill controls.
No visible horizontal clipping appears at either width.
Results correctly avoid scores and explain that extraction does not assess the CV or eligibility.

Final refreshed captures resolve the helper-copy finding at both widths in all three states.
Valid populated fields no longer show the minimum-length warning. Neutral field limits remain visible.
Verdict: ship the Sprint 1 extraction UI. Layout and reviewed state copy are accepted.
These screenshots use a simulated provider. This review does not validate real Gemini responses.

## Sprint 2 evidence and corrections

Mode: Operate. Reviewed both supplied reference files again before this brief.
Preserve the approved shell, pale canvas, white result surfaces, thin rules, and pill actions.
After extraction, provide Review CV evidence as the primary 44px action.
During matching, show Reviewing CV evidence in the existing inline live status region.
Retain extraction results and pasted text during matching errors. Reuse the tinted retry and sample fallback panel.
Privacy text must now explain that CV and job text go to Gemini for evidence review.

### Evidence result

Use one white evidence surface. Avoid nested cards.
Desktop columns: Requirement, Assessment, CV evidence, Your correction.
Show requirement name, Required or Preferred, and Eligibility where applicable.
Use existing Matched, Weak, Missing, and Unknown badges with explicit text.
Verified CV snippets use pale-gray quotation blocks with 14px text.
Missing and Unknown rows show explanations without invented quotations.
Rejected evidence becomes Unknown. Say Evidence could not be verified against your CV.
Never display the rejected snippet as evidence.
Clearly distinguish extracted job requirements from evidence found in the CV.
Do not show readiness calculations until Sprint 3 implements them.

### Local correction

Provide a native select labeled for its requirement. Minimum height: 44px.
Options: Matched, Weak, Missing, Unknown. Keep the current value selected.
Apply each change locally without an AI call.
After correction, show the visible self-reported badge and remove the quotation.
Explain that self-reported means the user's assessment, rather than verified CV evidence.
Announce the updated requirement and status through a polite live region.
Do not leave a CV assessment source label on a self-reported row.
Preserve keyboard focus on the changed select.

### Mobile

At 360px, stack each evidence row: requirement, status/source, quotation or explanation, then correction control.
Make the correction select full width. Preserve 20px page gutters.
Use at least 12px for new supporting text and 14px for evidence.
Long requirement names and explanations must wrap without clipping.

Review pending: evidence loading, results, rejected evidence, corrections, and errors at 360px and 1280px.
Sprint 2 final review: the orchestrator inspected the mobile evidence capture. Rows wrap, corrections are labeled, and rejected evidence remains explicit. QA verified both widths.

Sprint 3 adds a score card, group breakdown, coverage, eligibility panel, recommendation reasons, and ranked gap cards.
The orchestrator reviewed readiness-360.png and readiness-1280.png. Mobile cards stack and desktop cards share the row.
The existing light canvas, vermilion score ring, white cards, and restrained type hierarchy remain the visual basis.

Sprint 4 uses the established ruled roadmap rows and expandable day panels.
The orchestrator reviewed roadmap-360.png and roadmap-1280.png. Labels wrap, time budgets remain visible, and checkboxes have text labels.
Completion counts announce local changes. Existing warm gray canvas, white surfaces, and restrained accent match the report design.

Sprint 5 keeps the existing report surfaces. Saved reports use white cards with job title, company, date, and an Open action.
Save and Print to PDF appear beside the completed assessment. Success and storage errors use inline status feedback.
Delete saved reports remains available when stored data is damaged. Opening a report preserves original evidence and self-reported corrections.
Print output includes readiness, evidence, eligibility, gaps, and every roadmap day. Input panels and navigation stay outside the print surface.

PDF import uses the Your CV card and its existing field typography.
A separate editable preview appears above the CV field. Confirmation replaces the field and clears earlier analysis.
The orchestrator reviewed pdf-upload-360.png and pdf-upload-1280.png. Text and action controls wrap without horizontal clipping.

## Brand and readability update

The owner requested a new brand color and readable secondary typography while preserving the heading type.
Primary teal is #0f766e. Hover teal is #115e59. The surface background is #f0f4f3.
Inter serves body text, navigation, controls, metadata, evidence, and supporting copy. Body text is 16px. Small supporting text is at least 14px.
Heading and brand typography retain the existing geometric family.
Navigation follows Overview, Your fit, Sample report, Saved reports in both the header and icon rail.
Mobile navigation uses two columns to keep all labels readable.
Print report opens the browser print flow. Download PDF report generates a paginated document locally from current assessments and roadmap progress.

## ReadinessArc refinement — 2026-11-29

Mode: Operate within the landing preview and report summary.
Both supplied references were viewed again for this refinement.
The reference semicircles define geometry. The current teal tokens define brand identity.
This section overrides earlier thin score-ring guidance for this component.

### Contract and placement

Export one reusable ReadinessArc with score, assessed, matched, and total props.
Score accepts a percentage number or null. Other props are requirement counts.
Use the component in the hero preview and live or saved readiness summary.
The surrounding card heading shows the job title. Keep this heading outside the SVG.
The hero card shows Sample data outside the arc. Real reports never show this label.
Preserve the existing white surfaces, page grid, and heading family.

### Geometry and true values

Draw three concentric top semicircles with rounded caps.
Use stroke width 22 and radius difference 32. The clear radial gap is 10.
Suggested viewBox: 0 0 472 260. Center: 236,236. Radii: 224,192,160.
Tracks and fills must share identical paths. Set pathLength to 100.
Outer fill: score percent. Middle fill: assessed / total times 100.
Inner fill: matched / total times 100. Never substitute decorative arc lengths.
Clamp drawing values to 0–100. Zero total produces empty count rings without division errors.
Null score shows an em dash and unavailable readiness text. Never fabricate a zero overall score.

### Color and contrast

Outer, middle, and inner fills use --brand, --brand-tint-strong, and --status-matched respectively.
Suggested resolved colors: #0f766e, #478f86, and #376447.
Use a pale brand-tinted track such as #e1ebe8.
Every fill must reach 3:1 against its track and surrounding surface.
Every text label must reach 4.5:1 against its background.
Tracks remain decorative; metric labels communicate all values without color dependence.
Validate resolved CSS colors, including any inherited token overrides.

### Typography, legend, and copy

Center the score number without a percent sign. Use the existing headline family, 56px, weight 300.
Place Readiness below it at 14px. Keep the number physically 56px at mobile widths.
An HTML overlay avoids scaling the text with the SVG. Align its bottom above the semicircle baseline.
Below the chart, provide three focusable legend items with bold values and clear text labels.
For the sample, show: 49% readiness; 6 of 7 assessed; 3 of 7 matched.
Show three legend columns at 480px and above. Stack the legend below 480px.
Use 14px minimum legend text and visible keyboard focus outlines.
Keep the explanation exact: Matched counts full. Weak counts half. Unknown is excluded.
Provide this sample accessible description: Readiness 49 percent. 6 of 7 requirements assessed. 3 matched.
Generate equivalent descriptions from actual values. Describe null readiness as unavailable.
Avoid announcing each animation frame. Accessible values represent the final data.

### Interaction and motion

Animate arc fills and the center count together over 800ms with ease-out timing.
Start from zero only as an entrance transition. Never present animation progress as final data.
Reduced motion displays final values immediately.
Hovering or focusing a ring or legend item isolates its corresponding ring.
Dim other rings to 40% opacity. Preserve readable legend text and clear focus outlines.
Restore all rings on pointer exit or focus departure.
Keep all labels available without hover. The explanation never depends on interaction.

### Review acceptance

Review hero and real report at 360px and 1280px after implementation.
Confirm ring endpoints match 49%, 6/7, and 3/7 in the sample.
Check null readiness, zero counts, keyboard focus, hover isolation, and reduced motion.
Confirm title, sample label, legend, and explanation remain outside the SVG.
Compare canvas, whitespace, heading hierarchy, and semicircles against both reference files.


### ReadinessArc final visual review — 2026-11-29

Reviewed arc-hero-360.png and arc-hero-1280.png in docs/design/screenshots.
Reviewed arc-report-zero-360.png, arc-report-zero-1280.png, arc-report-full-360.png, and arc-report-full-1280.png.
Hero captures show the full page. Report captures show the isolated arc component.

The hero preserves the reference hierarchy, large left heading, right semicircle composition, pale canvas, and lower white cards.
Its title and Sample data label sit outside the chart. The legend and exact explanation remain readable.
Mobile navigation, actions, and cards stack without visible horizontal clipping.
The three legend items stack at mobile width and share a row on desktop.

The 100 score fits inside the mobile inner arc without touching its stroke or Readiness label.
Zero readiness and zero matched values show empty fill paths. Their pale tracks remain visible.
Full readiness, assessed, and matched values fill all three semicircles correctly.
The centered number remains visually consistent across widths. No percent sign appears beside it.
No layout correction is required in the reviewed captures.

Intentional reference differences: teal replaces vermilion under the approved brand update.
Three data-driven stroked semicircles replace the reference's decorative filled recruitment graph.
The white bordered hero card provides space for the required job title, legend, and explanation.
Mobile stacking adapts the desktop reference to the required 360px viewport.
These differences follow the current product brief and retain the reference's spacing and restrained typography.

The orchestrator reports runtime checks passing for 0, 49, and 100 scores, normalized paths, and count ratios.
The orchestrator also reports passing ARIA, keyboard focus, reduced-motion, and 800ms animation checks.
This visual review accepts the hero and isolated report arcs at both widths.
The isolated report captures do not establish surrounding report-card spacing or title placement.

Refreshed report captures now include the complete parent card at both widths.
Reviewed both zero and full-score cards again. The job title sits above the arc, outside the visualization.
Real report cards contain no Sample data label. Card padding, border, and rounded corners match the approved surfaces.
Recommendation, coverage, and estimate explanation remain readable below the arc.
The mobile 100 score still clears the inner stroke and label. No clipping or overlap appears.
The earlier crop limitation is resolved. Final verdict: accepted with no visual blockers.

### Verification record

The designer specified the chart, the frontend worker implemented it, and the designer accepted the final screenshots.
Typecheck, lint, 50 unit tests, 32 browser regressions, and the production build passed.
The focused check verifies 0, 49, and 100 fills at both widths, zero-cap hiding, exact accessible labeling, focus isolation, reduced motion, and an 800ms ease-out entrance.
Run node docs/design/readiness-arc-check.cjs with PLAYWRIGHT_CHROMIUM_EXECUTABLE set to your Chromium path.
The reusable component is shared by the sample hero and live/saved reports.

## Previous PDF CV picker

Mode: Operate. Extend the existing Your CV card on /analyze.
Preserve the current upload control and editable preview. ReadinessArc remains unchanged.
Show a native select labeled Previous PDF CV when this browser contains saved PDF CV entries.
Identify options by filename. Add saved dates where duplicate names need distinction.
Load selected CV opens the existing editable preview. Confirmation replaces the CV field through the existing flow.
Preserve current input until the user confirms the preview.
Provide Remove saved CV for the selected entry. Announce removal through inline status feedback.
Select the next available entry after removal. Hide the picker when no entries remain.
Use the existing field, secondary action, and destructive action styles.
At 360px, stack controls with full-width actions and minimum 44px touch targets.
Keep labels and filenames readable without horizontal clipping.
Privacy copy: Using a PDF saves it in this browser for reuse.
Do not imply that uploads from before this feature can be recovered.
Storage failures use inline feedback. Keep the current upload and preview flow usable.
Visual review remains pending implementation captures.

### Previous PDF CV visual review — 2026-11-29

Reviewed saved-cv-360.png and saved-cv-1280.png in docs/design/screenshots.
The picker stays inside Your CV and uses the established native field and pill action styles.
Previous PDF CV, Load selected CV, and Remove saved CV are visible at both widths.
The exact local-storage privacy sentence appears beside the upload guidance.
Mobile controls stack without page clipping. The selected native option truncates its timestamp within the field.
The filename remains identifiable. Desktop shows the full filename and timestamp.
The loaded text appears in an editable preview above the existing CV field.
The existing CV remains visible and unchanged. Confirmation and discard actions remain distinct.
The screenshots retain the reference canvas, white surfaces, generous spacing, and restrained heading hierarchy.
No visual blocker appears. The taller desktop CV panel reflects the expanded preview state.
The orchestrator reports passing browser checks for retained PDF data, edited text reuse, deduplication, removal, and storage fallback.
The orchestrator also confirms that reuse makes no API call and initial storage loading has a status message.
Verdict: accepted at both widths. No source changes or additional test runs were required for this review.

## Compact analysis input

The CV and Target Job text boxes share the same top edge and height on desktop.
PDF upload, preview, and reuse controls sit below the CV text field.
PDF guidance is one line: Text PDFs · 5 MB · 20 pages. Saved locally for reuse.
Saved reports sync across devices only after explicit consent; original PDF files and drafts stay in the browser.
The orchestrator checked alignment before and after PDF confirmation at 360px and 1280px.

The CV heading now includes an Upload / reuse PDF shortcut to the controls below the field.
Previous PDF CV remains visible with a disabled empty-state option when this browser has no saved PDFs.

## Job import and skill evidence profile — 2026-11-30

Mode: Operate. Extend the existing visual system without changing typography or brand tokens.
References: original-3b5017d442eb4884fc29f86aa32763d9.jpg and Screenshot 2026-11-29 005602.png.
Keep their generous spacing, white surfaces, pill actions, and clear heading hierarchy.
Use the current teal adaptation and readable Inter body text.

On /analyze, place Import job link beside Target Job, matching Upload / reuse PDF.
Place its URL field and Import requirements action below the job textarea.
Keep desktop textarea top edges and heights aligned. Stack controls at 360px.
Show fetching status, cancellation, replacement confirmation, and actionable errors inline.
A successful import fills editable text. Display source and job title separately.
Failure must preserve existing text. Blocked pages offer paste instructions.

Add Skill profile before Saved reports in both navigation surfaces.
On /profile, show the page heading, brief explanation, search, and source filter.
Use an expandable skill list with evidence counts and last-updated dates.
Expanded entries show original job context, date, and Found in CV or Self-reported labels.
Place projects in a separate section with add, edit, and remove controls.
Do not add a universal skill score or imply independent verification.
Signed-out users see one compact Google sign-in panel and an analysis link.
Keep Google sign-in optional and preserve analysis state during authentication.

Add Add to skill profile to report actions. Show an inline selectable evidence preview.
Save only after explicit confirmation. Announce cloud success only after server acknowledgement.
Include loading, empty, expired-session, save failure, retry, and deletion confirmation states.
Use: Drafts and original PDF files stay in your browser. Saved reports sync to your account only after explicit consent.
Keep minimum 44px touch targets, visible keyboard focus, and accessible status announcements.
At 360px, actions wrap without overflow. At 1280px, avoid narrow evidence columns.
Screenshot review remains pending implementation captures.

### Job import and profile screenshot review — 2026-11-30

Reviewed job-import-360/1280.png and skill-profile-360/1280.png.
The import preserves aligned desktop textareas, PDF reuse visibility, teal actions, white surfaces, and readable type.
Mobile controls stack without clipping. Profile navigation appears before Saved reports at both widths.
Signed-out profile copy clearly separates optional accounts from local analysis.
Differences: the references show recruitment marketing; these screens use task forms and an account entry state.
The mobile import capture has stale minimum-length help. The frontend reports this source copy is corrected.
Development badges appear in captures. They are not product UI.
Verdict: reviewed states have no layout blockers. Populated profile and evidence-selection screenshots remain unreviewed.

## Submission brand refinement

The mark combines an open C with one rising evidence step inside a teal rounded square.
The same vector mark appears in the header and browser favicon.
Keep the existing wordmark, teal tokens, and heading typography.
The quick-navigation group contains Overview, Your fit, Sample report, and Saved reports.
A separate UserRound profile shortcut sits at the rail's bottom-left position.
Keep Skill profile in the header for mobile access, where the rail remains hidden.
Use 44px controls and the existing active state. The desktop rail stays within the viewport.

Brand review: accepted at 360px and 1280px. The header mark remains clear at 36px and 44px.
The desktop profile shortcut is separated from report navigation at the viewport's lower-left edge.
Mobile retains the header profile link and has no horizontal overflow.
The favicon endpoint returns the shared vector mark. Two focused browser checks pass.
Differences from references: teal replaces vermilion by prior user direction, and the new original mark replaces the arrow.

## UI refinement audit pass — 2026-12-14

Mode: Operate for analysis and reports. Preserve the current teal identity and heading family.
References: original-3b5017d442eb4884fc29f86aa32763d9.jpg and Screenshot 2026-11-29 005602.png.
Use their spacing and restrained surfaces while improving task access.

### Compact navigation and analysis entry

At widths below 768px, show the brand and a 44px Menu disclosure in the header.
Hide the full navigation until expanded. Expanded links form a vertical list with 44px targets.
Expose aria-expanded, aria-controls, current-page state, and keyboard focus. Preserve every destination, including Skill profile.
Keep desktop navigation and the separate bottom profile shortcut.
The closed mobile menu must allow the first CV field to begin within 600px at a 360x800 viewport.
Use one brief context sentence above the form. Remove the duplicate preparatory guidance panel.
Place Fill example in a compact secondary toolbar. Show Start over only when the current draft contains data.
Style Start over as a quiet text action with a 44px target and existing confirmation.
Keep CV and job fields aligned on desktop. Use 320px desktop and 220px mobile textarea minimum heights.
Keep upload, previous PDF reuse, and job-link controls beneath the corresponding field.

### Readiness summary and actions

Use ReadinessArc consistently in sample and actual report summaries. Keep actual sample values and coverage.
Place the job title, recommendation, assessed count, and unknown count adjacent to the arc.
Keep Required and Preferred values visible in the breakdown.
Move the longer formula explanation into a native details disclosure labeled How this score works.
Preserve the evidence-readiness qualification and unknown exclusion explanation.
Use Save report as the primary report action. Use Download PDF report as a secondary action.
Use Print report and Add to skill profile as tertiary actions. Keep labels explicit.
At mobile widths, wrap actions with readable spacing and minimum 44px targets.

### Field affordance

Add the semantic token --field-border with value #7c8b86.
Use this border on white form controls. Its contrast against white is approximately 3.5:1.
Keep foreground text and existing white field surfaces. Use a 2px brand focus outline with an offset.
Apply tokens consistently to textareas, inputs, and selects while retaining validation states.

### Acceptance

Verify closed and expanded menus with keyboard navigation at 360px and desktop layout at 1280px.
Verify draft recovery, reset, PDF reuse, and job importing through their normal entry points.
Capture sample and actual report summaries to confirm chart and action consistency.
The scoring engine and evidence provenance remain authoritative.

### First-pass rendered review — 2026-12-14

Reviewed refinement-analyze-360/1280.png and refinement-report-360/1280.png against the first-pass specifications.
The closed mobile menu brings the CV textarea into the first viewport. The heading, example action, and field form a clear sequence.
Desktop CV and job textareas align. Stronger borders distinguish field boundaries from surrounding white surfaces.
The empty analysis state omits Start over. Upload and import shortcuts remain visible beside field labels.
Sample reports now use the shared readiness arc. Recommendation and assessed coverage precede the chart.
Required and Preferred values remain visible. How this score works provides a compact disclosure.
The teal identity, readable body font, and established heading family remain consistent at both widths.
Verdict: accepted for this pass. No visual blocker appears in the four captured viewport states.
Follow-up P2: constrain the desktop arc to a moderate maximum width. Its current scale creates a tall summary and substantial empty breakdown space.
Expanded navigation, disclosure contents, lower report actions, and interactive keyboard behavior require functional checks beyond these screenshots.

## Remaining UI refinement pass — 2026-12-14

### Shared semantic tokens

Keep the current teal brand and established headline family.
Define --text-muted, --border-subtle, --surface-muted, and --surface-active from the current neutral palette.
Define warning and error surface/foreground pairs from the existing status colors.
Use these tokens across forms, report summaries, navigation, and feedback states.
Maintain AA text contrast and the stronger --field-border control boundary.
Dark mode is outside this refinement scope.

### Workflow states

Use consistent loading, empty, success, and failure feedback across analysis, saved reports, and profiles.
A failure includes a concise heading, actionable explanation, and one named retry action.
Use live announcements for actual state changes. Empty status regions must not occupy layout space.
Keep valid user input and existing results visible during recoverable failures.
Explain disabled analysis actions immediately beside the action.
Show an intentional saved-reports empty state with Analyze your CV as its primary action and sample access secondary.
Hide Delete saved reports when there are no saved reports.
Profile loading must remain distinct from an empty profile. Failed reads show retry with retained data when available.
Show success confirmation without adding an unrelated Reload action.

### Landing hierarchy and summary scale

Preserve the hero promise, example entry, and sample readiness arc.
Limit large readiness charts to a moderate maximum width of 520px.
Align report breakdown content to its natural top position rather than stretching an otherwise empty card.
Remove decorative numbered step badges. Keep the three understandable workflow steps with semantic ordering where appropriate.
The lower product preview should emphasize actual CV evidence and the resulting next action.
Use one wider evidence preview and a compact next-step panel rather than three equal promotional cards.
Avoid repeating the same large readiness score below the hero.
Preserve fictional sample labeling and the evidence-readiness qualification.
At mobile widths, stack the evidence preview before the next step with readable spacing.

### Review coverage

Capture landing, saved-reports empty/error, profile signed-out/loading/error, and analysis feedback at 360px and 1280px.
Check keyboard focus and touch targets on state recovery actions.
Confirm draft persistence, saved report deletion, PDF actions, and the analysis pipeline remain functional.

### Remaining-pass rendered review — 2026-12-14

Reviewed polish-landing-360/1280.png and polish-empty-reports-360/1280.png.
Landing accepted at both widths. The simplified workflow steps and evidence-first preview clarify the product sequence.
The hero chart remains readable with stacked mobile legends. Teal actions and heading typography preserve the established identity.
The empty reports state provides an understandable next action and omits destructive controls.
P2 correction required before accepting the empty state: separate primary and sample actions with a 12px flex gap.
The current mobile secondary link wraps its final word onto a separate line. Use inline-flex with a 44px minimum target, or stack actions.
Desktop actions also need the same separation. Root received this finding for the frontend correction.
Visual review covers the four provided captures. Workflow keyboard behavior is verified separately by the root's functional checks.

Empty-state correction reviewed: polish-empty-reports-360/1280.png now separates actions clearly.
Mobile actions stack with readable full labels. Desktop actions align with a visible gap.
The root reports both targets measure 44px at each width and six focused checks pass.
Final verdict: accepted at 360px and 1280px. The prior action-spacing finding is resolved.
No visual blocker remains in the reviewed landing and empty-report captures.

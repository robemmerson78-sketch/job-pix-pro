# Phase 2 completion checkpoint — November 30, 2026

## Baseline and scope
Inspected commit c93bb67d55b4d8d12863630a0f6926428e912942 and its 17-file Phase 2 change set. The working tree initially matched that commit. No rebuild, dependency installation, AI prompt changes, deployment, or replacement project.

## Corrections
- `src/lib/types.ts`: separate tax lines and totals round to cents; legacy combined tax/markup calculation remains unchanged.
- `src/lib/backup-core.ts`: validate optional tax lines before restoring; damaged tax structures fail safely rather than creating a crashing job. Older backups without taxLines remain legacy.
- `src/lib/ai-photos.ts`, `src/routes/project.$id.tsx`, `src/components/ClarificationsBox.tsx`: both AI actions use the disclosed first four photos; missing selected photos abort instead of silently dropping them. Eight job photos remain supported.
- `src/components/FirstUseSetup.tsx`: reject nonfinite/out-of-range tax rates before saving any setup details.
- `src/routes/project.$id.tsx`: accessible names added to job, scope, task, labour and quote fields.
- `eslint.config.js`: exclude tool metadata and generated router/build output from full lint; source is still linted. Full lint now completes in seconds. No causal claim about the historical timeout beyond the successful current run.
- Formatting-only corrections in `src/lib/tax.ts` and `src/lib/use-online-status.ts` resolve existing Phase 2 lint errors.
- `src/lib/phase-two.test.ts`: 23 new regression tests for all 13 Canadian presets, noncompounding QST, cent rounding, custom/zero rates, pending/excluded lines, old/new backup compatibility, first-four selection, missing-photo rejection and online/offline failure handling.
- `AGENTS.md`, `roadmap.md`: record invariants and checkpoint.

## Actual checks
- `bun test`: 55 passed, zero failed across three files (includes 32 prior tests).
- `bunx tsgo -b --noEmit`: exit 0.
- `bun run lint`: exit 0, zero errors, seven existing fast-refresh warnings.
- `git diff --check`: exit 0.
- Harness automatic preview build: newest observed entry `build OK` at 16:40:55 UTC. No manual production build was run because platform instructions prohibit manual builds; production packaging is not claimed verified.
- Playwright Chromium at 390×844: skipped onboarding persisted, Quebec settings saved and inherited by a newly created job, registration saved/displayed, eight uploaded photos persisted with first-four selection and four not-analyzed badges, contractor notes survived reload and did not appear on quote, both AI buttons disabled offline, GST $20 + QST $39.90 produced total $459.90 on $400 labour, privacy and terms loaded, no horizontal overflow on quote and no browser page errors.
- Screenshots visually inspected. Initial browser assertions were corrected to wait for hydration and account for CA$ currency formatting; final complete run passed.
- All content routes inspected for distinct title/description/social metadata.

## Limits and next step
Phase 3 PDF generation/export was not implemented: bounded credit budget was reserved for completing Phase 2 verification. Existing document Share still shares text; Print / PDF still uses the browser print dialog. Next step is a separate client-side document PDF export, preserving billable-line filtering, current taxes and document layout, with file-share capability detection and download fallback; no native work, accounts, payments or deployment.

Not tested: physical Safari/iPhone or Android, HEIC/camera, native share sheet/download, actual print/PDF output, offline reload/app-shell caching, live provider drafting/clarifications, storage pressure, assistive technology. Mobile Chromium is not equivalent to an iPhone test. Province rates remain editable presets, not a taxability determination; support mailbox and legal publisher details still require owner confirmation. Phase 1 best-effort per-instance AI limits remain unchanged and are not a guaranteed spend cap.

## December 2, 2026 — Phase 2 closeout and bounded Phase 3 starter

Baseline: current HEAD `371a38b`, clean at first inspection. The earlier sections above are the November 30 historical checkpoint, not claims of rerunning those manual checks today.

### Phase 2 closeout
- Inspected current tax totals/backups, first-four selection in both AI actions, offline guards, onboarding validation, privacy/terms and content-route metadata against the checkpoint. No new in-code tax/photo/onboarding regression found; completed implementation left intact.
- Actual environment regression: full lint traversed generated `.oj-cache` (41 MB), taking the full 600-second command limit before SIGTERM. Added only `.oj-cache` to global ESLint ignores; source rules remain unchanged. Full lint then completed with zero errors and the same seven fast-refresh warnings (one ClarificationsBox, six UI files).

### Phase 3 implementation
- `src/lib/document-model.ts`: explicit customer-facing mapping, existing `isBillable()` and `totals()` reused, scope/tasks/prices preserved, configured/legacy taxes unchanged. Includes registration, contact/customer/job fields, quote/invoice identity, deposit, terms, validity, customer notes and signatures. The current job model has no separate paid/sent status field; none invented.
- `src/lib/document-pdf.ts`: dynamically loaded local PDF generation with pdf-lib/fontkit, bundled licensed DejaVu font, A4 text layout, wrapped long text and long words, page numbering, normal material rows kept together and table headers repeated on continuation. Exceptionally long rows continue rather than truncate. Includes business logo; unreadable logo or unsupported font characters fail visibly rather than silently omit content. Paper colors resolve from semantic app colors, with dark-mode contrast correction. This follows the document's sections, not a pixel-identical screenshot of the HTML.
- `src/lib/file-delivery.ts`, `src/routes/document.$id.tsx`: Export PDF prepares the file, then separate synchronous-click Download PDF / Share PDF actions preserve browser activation. Native file sharing is capability-detected; unsupported/failed sharing falls back to download, cancellation is respected, object URLs revoke after 30 seconds. Existing text Share and Print / PDF preserved. Error/retry UI and phone-sized control layout added; no saved-job mutations, third-party PDF service, server PDF endpoint, deployment or native work.
- Internal `jobNotes`, photos, clarification answers and pending duplicate suggestions are not mapped. `project.notes` remains customer-facing, as it was already rendered in the document. Pending/excluded materials never appear or bill; legacy unconfirmed `ai` lines without `pending` retain existing billable behavior.

### Actual verification this turn
- `bun test`: 60 passed, 0 failed, 170 assertions across four files, including five new document-mapping tests in `src/lib/document-model.test.ts` and all 55 prior tests.
- `bun run lint`: exit 0, zero errors/seven existing warnings after excluding generated cache. `git diff --check`: exit 0.
- Platform automatic preview check: latest observed `build OK` at 23:02:29 UTC. No manual build or standalone typecheck invoked, per platform instruction that those checks are automatic; separate TypeScript command output and production packaging are not claimed.
- Playwright Chromium desktop and 390×844: generated/downloaded a five-page quote with long scope and 46 billable materials, a two-page invoice, and a Share PDF download fallback. Saved jobs unchanged; no browser page/console errors during successful exports. A simulated font HTTP 503 produced a visible error, then retry succeeded.
- Downloaded files were 14–23 KB, application/pdf blobs with valid parsed PDFs; pypdf confirmed registration/customer fields, customer notes, GST/QST, $19.99 subtotal and $22.98 total, final long-scope marker and last material, absence of private/pending/excluded markers, and invoice omission of quote validity/client signature. PDF pages 1 and 4 rendered with pdftoppm and visually inspected; desktop/mobile screenshots inspected, phone controls corrected and rerun without horizontal overflow.
- Added dependencies `pdf-lib`, `@pdf-lib/fontkit` in package.json/bun.lock, font/license in `public/fonts/`, and architecture rule in AGENTS.md. Other changed files are listed above plus eslint.config.js and roadmap.md.

### Still external/manual or unverified
Physical iPhone/Safari and Android, native file share sheets/Save to Files, actual browser print, HEIC/camera, offline app-shell reload and font/chunk availability, storage pressure, assistive technology, live AI drafting/clarifications, owner legal/support confirmation, and published production packaging remain unverified. PDF generation is in memory; extreme job sizes can exhaust device memory. Fonts unsupported by the bundled typeface require existing Print / PDF; no claim of universal-script coverage. No app was published or deployed.
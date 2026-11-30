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
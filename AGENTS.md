<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Rules
- Supplier search builders accept raw material names and encode once; absent names yield no link. Known RONA product links must be HTTPS product paths on RONA's exact host, otherwise use named search — avoids homepage and unsafe outbound fallbacks without catalog lookup.
- Material ownership: `ai` = untouched AI line (replaceable on redraft), `pending` = new unconfirmed suggestion (excluded from totals/documents), no tag = contractor-owned and never changed by AI; all merging lives in the pure `src/lib/draft-merge.ts` — keeps redraft rules testable in one place.
- Job display photos live in IndexedDB (`src/lib/photo-store.ts`); jobs keep `idb:<id>` refs, and inline `data:` photos from older jobs stay valid. Delete a stored photo only when no job references it, so duplicated jobs keep their photos.
- Public AI server functions must call `guardAiRequest` (`src/lib/ai-guard.ts`) first. It enforces size caps plus best-effort per-instance rate limits, because the app has no accounts or shared store.
- All localStorage writes go through safe writers that return success. A refused save must warn the user and never throw or silently drop edits.
- New separate-tax jobs round tax lines and totals to cents; jobs without taxLines retain their original calculation to preserve legacy quotes.
- Both AI workflows reject missing selected photos rather than silently reducing the disclosed first-four selection.
- Client-side PDF export uses the explicit customer-facing allowlist in `document-model.ts` and the existing `totals()` calculation; dynamically load the PDF writer only on export to keep private notes out and avoid server-side PDF work.

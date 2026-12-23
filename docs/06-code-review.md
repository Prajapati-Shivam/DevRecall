# Stage 6 — Release review

## Approved changes and verification

The fixes are in `8fb8b73`. The user approved the recommended R1–R3 fixes and regression tests after the review checkpoint `0d50381`. R4 and R5 remain open. R6 and R7 remain risks. No other fixes were approved. The original findings below describe the pre-fix application at `c6ea262`. Original line references apply to that commit.

| Issue | Implementation | Checks |
| --- | --- | --- |
| R1 | [Reset the workspace session](../src/components/workspace.tsx#L33) on local clear or a peer deletion event. Unmounting cancels imports and [pending saves](../src/lib/storage.ts#L32). Ordinary updates still warn about conflicts. | [Two tabs](../tests/e2e/workspace.spec.ts#L352) start with a saved correction and an open note editor. Clearing removes search, editor, preview and sharing controls. The unrelated key survives. [After clearing](../evidence/screenshots/06-cleared-peer.png) |
| R2 | [One snapshot check](../src/components/workspace.tsx#L115) controls coverage and rows for each period. [Project removal](../src/components/workspace.tsx#L414) drops cached imports. | [Scope and removal tests](../tests/e2e/workspace.spec.ts#L389) cover exact, wider, overlapping and narrower periods. The three preview formats omit stale commits, retain local notes and preserve heads and warnings for covered periods. |
| R3 | [The save helper](../src/components/workspace.tsx#L90) waits for a [replacement draft](../src/components/workspace.tsx#L267) to persist before switching. First drafts and explicit edits still work in memory. | [Quota and conflict tests](../tests/e2e/workspace.spec.ts#L458) check preview and downloaded text. Retry succeeds after the simulated quota restriction is lifted. |

All three high-severity findings passed regression checks. See the [validation record](../evidence/06-review.md) for commands, failures during test development and limitations. Clearing cannot revoke downloads or clipboard copies already made. Changes held only in memory must be exported before reload. Verify hosting controls before any public deployment.

## Original release review

**Hold release at `c6ea262`.** Three high-severity defects affect privacy, report accuracy and edit recovery. The existing suite passed. The [additional checks](../evidence/logs/06-observations.log) reproduced failures outside its coverage. File references below refer to the reviewed commit.

## High · Verified release blockers

### R1 · A cleared draft remains exportable in another tab

[Workspace, lines 59–72, 251–265 and 435–443](../src/components/workspace.tsx#L59) · [Storage, lines 42–52](../src/lib/storage.ts#L42) · FR-09

Save a fictional edit, open Reports in a second tab, type a search in the first tab and clear local data there. Chrome confirmed that the key disappeared. The search text remained in the clearing tab. The [second tab](../evidence/screenshots/06-other-tab.png) displayed the edit and downloaded it in Markdown after receiving the change notification. A shared browser can still expose data the user just cleared.

The listener only updates status. The initiating tab resets saved data and imports but leaves transient controls intact. Use one reset path for successful local clearing and removal events in peer tabs. Cancel pending work, close editors and discard search, filters, draft previews and cached imports. Distinguish ordinary edits in another tab from deletion. [MDN documents which tabs receive the event](https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event).

**Acceptance check.** With two tabs and an open editor, clear in one. Neither tab may display, export or restore the prior values. A normal concurrent edit should still warn about a stale revision. Preserve unrelated storage keys.

### R2 · Reports reuse commits after losing their import coverage

[Workspace, lines 94–128, 236–248 and 379–383](../src/components/workspace.tsx#L94) · [Draft selection, lines 16–26](../src/lib/report.ts#L16) · FR-02, FR-03, FR-06

Import March 8 UTC with one commit and partial coverage due to a page limit. Generate a weekly report for March 2–8. The text preview kept the commit but labeled the project unqueried, losing the page-limit warning and pinned head. Removing and adding the same repository again also restored the old head without another request. These results can mislead a reviewer about what was queried.

Coverage checks date containment. Commit selection checks branch, author and zone independently and skips containment. Removing a repository leaves its snapshot in memory. Use one eligibility rule for the requested view or draft. Require a fresh query for a wider period, as specified in the [architecture](02-architecture.md). Keep local notes and explicit unqueried coverage. Invalidate removed projects and preserve compatible narrower views with warnings.

**Acceptance check.** Compare Timeline and each export for wider, overlapping, exact and narrower scopes. Removing and re-adding must start unqueried. Already saved drafts should retain their original evidence.

### R3 · Failed regeneration discards the only copy of an edit

[Workspace, lines 74–92 and 236–249](../src/components/workspace.tsx#L74) · [Persistence, lines 32–39](../src/lib/storage.ts#L32) · FR-07

Generate a demo draft. Simulate a quota failure for subsequent browser writes. Save an edited entry and verify the correction appears in the preview with the memory-only warning. Confirm regeneration while writes still fail. The correction disappeared from the preview and was absent from storage. The replacement never persisted.

The shared update helper installs the candidate in both React state and the current reference before awaiting persistence. A failed write leaves that candidate active. For replacements, retain the previous working draft until the candidate saves successfully. Keep the prior version exportable on failure and explain how to retry. Preserve initial draft creation in memory when storage is unavailable.

**Acceptance check.** Cover a rejected replacement under quota and a stale revision, verify the prior edit survives in preview and download, then check a successful retry and cancellation.

## Medium · Verified defects

### R4 · A repeated final page reports complete coverage

[Adapter, lines 124–148](../src/lib/github.ts#L124) · [Existing test, lines 122–128](../tests/github.test.ts#L122) · FR-03

Return the same valid record twice, advertising a next page only on page one. The adapter deduplicated correctly but reported complete coverage with two pages and one match. A distinct second record produced two matches. The loop exits on a missing next link before checking progress. Flag a nonempty repeated later page as partial with a pagination reason before accepting termination. Test repeats both with and without a next link.

### R5 · Same-named repositories are indistinguishable in reports

[Workspace, lines 101, 140, 318, 394 and 450–451](../src/components/workspace.tsx#L101) · [Serialization, lines 46–61 and 70–82](../src/lib/report.ts#L46) · FR-03, FR-07, FR-08

Select `fictional-lab/lantern` and `sample-lab/lantern` on main. The daily report showed two coverage lines labeled `lantern / main`, one partial and one unavailable. The owner of the failed project cannot be recovered from a commit link when it has no entries. Use owner/repository labels for public selectors, accessible names, draft headings and coverage in all exports. Keep demo names. Check a note-only project and an empty one alongside an identically named repository.

## Medium · Potential risks

### R6 · Stored source and duration fields can contradict each other

[Row schema, lines 94–105](../src/lib/activity.ts#L94) · [Draft schema and serialization, lines 9–12 and 77–82](../src/lib/report.ts#L9) · [Load, lines 27–30](../src/lib/storage.ts#L27)

A deliberately inconsistent version-one snapshot with 45 minutes on a Git row parsed and serialized as user-entered minutes. No normal Git import produced this state. Storage validates field shapes without enforcing provenance. Validate cross-field invariants for note-only durations, categories, project membership and compatible source kinds. Preserve inconsistent data for recovery and prevent misleading export.

### R7 · Shared quota controls need deployment verification

[Route, lines 6–7 and 37–51](../src/app/api/activity/route.ts#L37) · [Adapter, lines 15–20 and 66–85](../src/lib/github.ts#L15)

Concurrency and cooldown live in one process. A later response can shorten a longer cooldown, and repeated secondary limits have no escalating fallback. No distributed failure was simulated. Retain the longest active delay, track repeated limits per the [GitHub retry guidance](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api#handle-rate-limit-errors-appropriately), and verify shared hosting limits before public exposure. Exercise overlapping responses with a fake clock.

## Low · Optional improvements

- [Workspace, lines 117–139 and 398–418](../src/components/workspace.tsx#L117) recomputes date conversion and sorting on render and mounts every draft entry. Profile the supported maximum of 2,500 commits plus 500 notes before adding caching or paging. No latency regression was measured.
- [Scope and coverage, lines 301–314 and 399–400](../src/components/workspace.tsx#L301) could name the committer timestamp explicitly and announce a concise coverage summary. [Focus and mobile styles](../src/app/globals.css#L35) and the [360 px test](../tests/e2e/workspace.spec.ts#L63) cover part of the workflow. Check focus return, long project names and status announcements with assistive technology.

## Other review results

- Strict TypeScript, runtime parsing, an injectable GitHub adapter and pure report functions separate most boundaries. The workspace combines import state, saving and rendering. R2 is a concrete reason to share scope selection.
- [Request validation](../src/app/api/activity/route.ts#L13) limits JSON to 4 KiB. [Adapter requests](../src/lib/github.ts#L68) use a fixed HTTPS host, validated coordinates, manual redirects and locally constructed page numbers. The code forwards no browser credentials or notes. Bounds include five pages, 2 MiB per decoded body, five seconds per request and 20 seconds per project.
- [Attribution and filtering](../src/lib/github.ts#L93) verify public metadata, numeric account identity, exact ref and a pinned SHA. Tests exercise linked authors, unlinked activity, conflicting duplicates, forks, DST and exclusive upper bounds. A report describes returned history and explicit notes. It cannot establish total work, completion or productivity.
- [Source controls](../src/components/workspace.tsx#L267) render text through React and construct GitHub links from validated fields. [Serializers](../src/lib/report.ts#L34) escape Markdown, quote CSV fields and prefix formula-like values. Tests compare exports to previews and distinguish edits, notes and supplied minutes. Real spreadsheet interpretation remains unverified.
- The [baseline](../evidence/logs/06-baseline.log) passed with 64 Vitest tests, 10 Chrome tests and zero npm audit findings. See the [stage record](../evidence/06-review.md) for limits and approval status.

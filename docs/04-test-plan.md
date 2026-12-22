# Stage 4 — Test plan

The matrix traces each [Stage 1 requirement](01-understand.md) to a reproducible check. Vitest runs the adapter, import route and pure functions without network access. Playwright uses the local production build in Chromium. The browser intercepts import responses and blocks external requests. Test timestamps and IDs are fixed. Live verification runs separately with an approved public repository.

## Acceptance matrix

| Requirement | Vitest coverage | Playwright coverage |
| --- | --- | --- |
| FR-01 · Offline demo | Fixture sources produce deterministic drafts. | At 360 px use keyboard focus, filter the fictional timeline, inspect a fixture source, save a note, generate a report and download Markdown while offline. |
| FR-02 · Scoped public import | Check exact ref and pinned SHA, ID-based author matching, start and exclusive end, unmatched authors, canonical repository identity and deduplication across pages. | Add two repositories, import the same SHA in both and check both links, authored scope and visible records. |
| FR-03 · Coverage | Distinguish successful empty, missing, private, unlinked, capped, interrupted, malformed and repeated responses. | Observe loading, partial coverage in timeline and report, unavailable and successful empty results, and a failed import after an author change. |
| FR-04 · Find activity | Check conventional categories and fallbacks for blank, Unicode and unknown text. | Combine text, project, category and date filters. Verify the remaining timeline row and fixture ID. |
| FR-05 · Manual notes | Validate note minutes and bounds. Verify explicit blocker, next-step and testing entries. | Create a meeting and a timed test note, reload, edit, delete and reload again. |
| FR-06 · Traceable drafts | Generate all three formats, compare against known source IDs, verify grouping, explicit minutes, empty and partial output, and byte determinism under reordered input. | Generate standup and weekly drafts in the demo and a scoped standup with mocked public activity. |
| FR-07 · Review and edit | Verify edited wording and source survive serialization. | Save a draft edit, reload, dismiss regeneration, inspect sources and check separation of pending and saved wording. |
| FR-08 · Export | Check multiline and quoted CSV round-trips, spreadsheet prefixes, escaped Markdown, scope, coverage, source and explicit duration. | Compare downloaded Markdown, text and CSV against previews. Compare clipboard text against the text preview. |
| FR-09 · Local data | Test version-one snapshots, stale revisions, quota failures, corrupt/future data preservation and scoped deletion. | Verify notes and theme persist, expose malformed-state recovery and clear data after confirmation. |
| FR-10 · Automation | Verify byte determinism of the shared reporting engine. | CLI and scheduled workflow are deferred to Automate. |
| NFR-01 · Privacy | Verify outgoing host and paths, rejected invalid and ineligible requests, no redirected or private history fetch, and no author-email fields in projected results. | Verify markup is displayed as text, only generated GitHub commit links are present, and synthetic note text and draft edits stay out of import payloads. |
| NFR-02 · Limits and recovery | Verify date span and body caps, five-page cap, timeout budget and cancellation, retry guidance and failed or malformed page handling. | Observe progress and cancellation control, show missing-repository guidance, and verify partial coverage survives export. |
| NFR-03 · Keyboard and responsive layout | — | Check initial tab sequence, outline style, named controls, textual statuses and width at 360 CSS pixels. Desktop report and import views use the default viewport. |
| NFR-04 · Reproducibility | Fixed synthetic metadata, SHA, author IDs, dates and expected result sets. | Synthetic screenshots and separate sanitized logs. |

## Run and interpret results

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run typecheck
npm.cmd test
npx.cmd playwright install chromium
npm.cmd run test:e2e
```

The Playwright suite starts the built application on loopback port 3144. Set `PLAYWRIGHT_CHANNEL=chrome` to use installed Chrome instead of installing bundled Chromium. Run build and standalone TypeScript checking in sequence because Next.js regenerates route types during build. Traces and failure screenshots remain in `test-results/`. Successful screenshot attachments are also available there. Restore a fresh browser context between runs.

Treat a failing assertion as a product defect only after separating harness and fixture problems from the observed behavior. Keep verified failures active for the Debug stage. Page snapshots alone cannot establish accessibility compliance. CSV round-trips check encoding and protective prefixes. Spreadsheet rendering, coverage percentages, Firefox, WebKit and assistive-technology testing are outside this run. See the [actual results](../evidence/04-test.md) and [defects](defects.md).

# Stage 4 — Test

- **Date** — 2026-12-22, workspace date.
- **Model** — GPT-6.2 Sol, High reasoning. The user confirmed the recommended setting. High effort was selected for testing attribution, calendar boundaries, report provenance and browser behavior. No selector screenshot was supplied.
- **Objective** — Verify the MVP against the Stage 1 acceptance criteria and record reproducible defects.
- **Starting commit** — `7e61038` (Build).
- **Capabilities** — Repository inspection, test and documentation edits, terminal execution, Vitest integration mocks, Playwright browser verification, live public import, screenshot review and staged diff inspection.

## Deliverables and decisions

- [Acceptance matrix and run instructions](../docs/04-test-plan.md) cover all Stage 1 requirements. Workflow automation is due in Stage 8.
- [Defect register](../docs/defects.md) records three open defects and reproduction commands. The assertions stay active for Debug.
- `tests/github.test.ts`, `tests/reporting.test.ts`, `tests/storage.test.ts`, `tests/fixtures/synthetic.ts` and `tests/e2e/workspace.spec.ts` exercise defensive request validation, evidence attribution, draft semantics and browser workflows. Vitest and Playwright use separate configurations. TypeScript checking includes the new test sources.
- Vitest mocks GitHub responses at the adapter and route boundaries. Playwright intercepts import responses at the browser boundary and aborts external requests. The live check ran separately against the user-approved repository, with its default branch and the owner's login as the explicit author.

## Executed checks

| Check | Status | Observed result |
| --- | --- | --- |
| `npm.cmd run lint` | Passed | Exit 0. |
| `npm.cmd run build` | Passed | Exit 0 with telemetry disabled for the check. Built static shell and dynamic activity route. |
| `npm.cmd run typecheck` | Passed | Exit 0 after build. A first overlapping attempt encountered missing generated route types. [Build and compiler output](logs/04-checks.log) |
| `npm.cmd test` | Failed | Exit 1. 59 passed, 1 failed, 0 skipped across 4 files. DR-01 maps a headerless secondary rate limit to missing-branch guidance. [Vitest output](logs/04-vitest.log) |
| `npm.cmd run test:e2e` | Failed | Exit 1 with the installed Chrome channel. 6 passed, 2 failed, 0 skipped. DR-02 carries a failed result into a different author scope. DR-03 saves text when opening a source. [Playwright output](logs/04-playwright.log) |
| Live activity smoke test | Passed | Exit 0. The production route returned HTTP 200 for the approved public DevRecall repository, branch main, December 16–22 UTC. One page, four matching commits, complete coverage and zero unlinked author records during the run. [Live output](logs/04-live.log) |

The first browser run exposed two harness mismatches. Windows clipboard text used CRLF, so the rerun compared clipboard content after normalizing line endings. The duration assertion now checks plain text because Markdown escapes punctuation. The source-inspection check was strengthened to reload after opening the source, which reproduced DR-03.

## Browser evidence and limits

- [360 px offline timeline](screenshots/04-mobile.png)
- [Reviewed draft and plain-text preview](screenshots/04-reviewed-report.png)
- [Partial coverage from mocked public imports](screenshots/04-partial-import.png)
- [Saved author in the stale-coverage reproduction](screenshots/04-stale-coverage.png)
- [Saved text after source inspection and reload](screenshots/04-source-inspection.png)

Only synthetic content appears in browser captures. Failure traces are local in `test-results/` and the excerpts above are sanitized. Code coverage percentages, actual spreadsheet behavior, cross-browser compatibility, and checks with assistive technology were not measured. Live metadata and throttling may change between runs.

**Commit** — `test: verify activity attribution reporting and browser workflows`

## Original Stage 4 prompt

```text
Continue DevRecall. Read AGENTS.md, requirements, architecture and implementation.

Act as an independent QA automation engineer. Create a test matrix mapped to original acceptance criteria. Use Vitest for unit and integration tests and Playwright for browser tests.

Test:

GitHub ingestion:
- Valid public repository, invalid repository identifier, private/missing/empty repository.
- Selected branch and exact author filtering; unmatched author data.
- Pagination, duplicates, rate limit, failed requests, malformed responses and partial results.
- Date boundaries, timezone conversion, week start, daylight saving transitions where relevant.
- Deduplication across pagination and different repositories.
- No author-email leakage; no private repository or arbitrary URL access.

Normalization and reporting:
- Conventional commits, unknown messages, empty strings, Unicode and multiline messages.
- Cross-project and selected-period grouping.
- Correct handling of notes and explicitly provided durations.
- Generated entries correspond to input evidence; no invented hours, next steps, blockers or completed work.
- Empty input and incomplete source coverage are clearly represented.
- Same input/configuration produces the same report output.
- Edits do not silently disappear; report rerun behavior matches requirements.

Exports and privacy:
- Markdown, plain text and CSV content matches the report.
- Quoting, embedded line breaks and spreadsheet formula-like values.
- Safe source URLs, untrusted commit text and stored malicious-looking text.
- Personal notes are not sent to server/API endpoints.
- Malformed/versioned local storage, reload persistence and clear-data behavior.

UI:
- Demo workflow without network.
- Add repository and import with mocked GitHub responses.
- Timeline search/filter, add/edit note, generate/edit/export report.
- Loading, errors, partial coverage, keyboard access and responsive layout.

Use synthetic fixtures and mocked GitHub responses for reproducible tests. Separately attempt a live smoke test against an approved public repository if network access allows. Do not test with employer or confidential data.

Actually run lint, typecheck, unit/integration tests, Playwright tests and production build. Save real pass/fail/skip counts and coverage if measured.

Record genuine defects with reproduction steps, severity, expected/actual behavior and relevant outputs. Do not hide failures or weaken assertions; defer product fixes to Debug unless necessary to run the harness.

Create:
- docs/04-test-plan.md
- docs/defects.md
- evidence/04-test.md
- sanitized test logs and browser screenshots/traces where available

Finish with actual results, observed defects and any unverified cases.
```

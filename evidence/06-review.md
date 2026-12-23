# Stage 6 — Review

23 December 2026 · Assess release readiness of `c6ea262` against the [requirements](../docs/01-understand.md), [architecture](../docs/02-architecture.md), [API contract](../docs/api-contracts.md) and [reporting rules](../docs/reporting-and-privacy.md).

**GPT-6.3 Astra, High** — the user confirmed both settings in chat. Stage 5 used the same settings. High reasoning suited tracing scope, storage and provenance across asynchronous browser state and the server. The review ran in the existing conversation. A fresh Codex session and a selector screenshot were unavailable. I independently inspected the committed source and reproduced behavior with new fixtures.

## Decision

The [review](../docs/06-code-review.md) identifies three release blockers, two medium defects, two potential risks and optional usability and performance work. The recommendation is to fix R1–R3 before release. A passing baseline alone missed all five verified findings.

## Evidence before product changes

I read the repository instructions, prior evidence and tests, inspected Git history with `git log --oneline -12`, checked `git status --short --branch` and reviewed numbered source and configuration files in PowerShell. I used the terminal for checks, Playwright for browser observation and a downloaded Markdown comparison, and Git for diff review. The [baseline output](logs/06-baseline.log) records the commands and outcomes on Node 24.11.1 and npm 11.6.2.

| Command | Result | Exit |
| --- | --- | --- |
| `npm.cmd run lint` | Passed | 0 |
| `npm.cmd test` | Passed · 64 of 64 in four files | 0 |
| `npm.cmd run build` | Passed · Next 16.5.3, telemetry disabled | 0 |
| `npm.cmd run typecheck` | Passed | 0 |
| `npm.cmd run test:e2e` | Passed · 10 of 10 in Chrome, 52.6 s, no retries | 0 |
| `npm.cmd audit --json` | Passed · zero reported advisories | 0 |

Two one-off `node --input-type=module` checks read scripts from standard input. Both exited 0 because they recorded observed values. The [observations](logs/06-observations.log) show which product expectations failed.

- **Failed in Chrome** — after clearing storage, the [other demo tab](screenshots/06-other-tab.png) retained the fictional correction and exported it. The initiating tab kept its search. With simulated quota errors, a failed replacement discarded an in-memory correction. Mocked imports exposed a wider report with missing coverage, stale data after re-adding a project and ambiguous labels.
- **Failed in the adapter** — a terminal repeated page produced complete coverage. A distinct terminal page returned both records as expected.
- **Potential risk confirmed with constructed input** — a manually inconsistent stored draft passed validation with minutes on a Git entry. The normal import path did not generate that input.

The probes used isolated browser data and no live GitHub requests. No other browsers, assistive technologies, real spreadsheets, deployment controls, peak-load profiling or live throttling were tested. No code coverage percentage was measured.

## Approval and implementation

The user approved the recommended R1–R3 changes and regression tests. R4–R5 are deferred, R6–R7 remain risks and the optional improvements are outside this approval. No further stage was started. The [updated review](../docs/06-code-review.md) links to the implementation and checks. Use `git show 8fb8b73` for the product and test diff.

- Changed `src/components/workspace.tsx` and `src/lib/storage.ts`. A fresh workspace session resets transient UI and cancels queued work. A shared scope check keeps rows aligned with reported coverage. Replacement drafts become active only after successful storage. Initial drafts and explicit edits can still be used in memory.
- Added five regression cases in `tests/e2e/workspace.spec.ts`. The [peer tab after clearing](screenshots/06-cleared-peer.png) shows the demo report builder without the earlier draft.
- Updated this record, the review and the [evidence index](README.md). The [regression log](logs/06-regressions.log) includes diagnostic excerpts and final results.
- Per the user's additional instruction, `git ls-tree` and `git log` confirmed `AGENTS.md` was committed in `751e50f`. Its pre-existing local Next.js additions remain unstaged. Only the untracked lifecycle prompt file was added to `.gitignore` in `0c7b69d`. `git check-ignore -v DevRecall_Codex_Lifecycle_Prompts.md` passed with exit 0.

### Validation after approval

The first filtered Chrome run on the previous build exited 1. Both R2 assertions caught the stale data. Three checks compared plain text to Markdown with escaped punctuation and stopped before testing clear or replacement. I switched these to the plain-text preview. The [initial review observations](logs/06-observations.log) independently established the clear and quota failures.

The first complete post-fix Chrome run exited 1 with 14 passed and one timeout locating the note field. Selecting its accessible textbox role and name resolved that test setup problem. The isolated rerun passed, then the full suite passed. No product changes were needed for either test correction.

| Final check | Result | Exit |
| --- | --- | --- |
| `npm.cmd run lint` and `npm.cmd run typecheck` | Passed | 0 each |
| `npm.cmd test` | Passed · 64 of 64 | 0 |
| `npm.cmd run build` | Passed · Next 16.5.3, webpack | 0 |
| `npm.cmd run test:e2e` | Passed · 15 of 15 in Chrome, no retries | 0 |
| `npm.cmd audit --json` | Passed · zero reported advisories | 0 |
| `node .local/test-live.cjs` | Passed · approved public DevRecall project, owner as author, main, December 16–22 UTC. HTTP 200, four matches on one page, complete coverage and zero unlinked records. | 0 |

The live smoke helper is local to this workspace. The additional cross-tab tests used Chrome with shared local storage. Existing external copies cannot be cleared by the app. In-memory edits remain vulnerable to reload. The original browser and deployment limitations still apply.

Suggested evidence commit — `docs: record approved Stage 6 fixes and validation`.

### Follow-up prompt

```text
Apply only the approved high-priority DevRecall review fixes.
Avoid unrelated refactoring. Add relevant regression tests,
run the full validation suite and update the review and stage
evidence with actual results and remaining limitations.
```

## Original prompt

```text
Start a fresh Codex session for DevRecall. Read AGENTS.md, requirements, architecture, implementation, tests and Git history.

Act as an independent principal engineer reviewing the project for release.

First perform a read-only review of:
- Correctness, architecture and separation of concerns
- TypeScript safety and validation
- GitHub author attribution, branch scope, pagination and date boundaries
- Duplicate detection and report source traceability
- Distinction between Git evidence, manual notes and user-edited text
- Unsupported inferences about productivity, working hours or completed tasks
- Browser storage behavior, clearing data and privacy
- Server endpoint validation, SSRF prevention, rate limits and request bounds
- Least-privilege credential handling, safe links and untrusted text rendering
- CSV formula injection safeguards
- Error handling, partial coverage and resource use
- Accessibility, responsive design and usability
- Test quality, dependencies and release readiness

Create docs/06-code-review.md with findings ordered by severity, file and line references, impact, supporting evidence and actionable recommendations. Distinguish verified defects, potential risks and optional improvements. Identify release blockers.

Present the findings and wait for my approval before making product changes.

After approval, implement justified high-priority fixes, add regression tests and run the complete validation suite.

Create evidence/06-review.md with review decisions, approved fixes, actual validation and remaining limitations. Do not claim the app is completely secure or that Git activity captures all work.
```

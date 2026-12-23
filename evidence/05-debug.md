# Stage 5 — Debug

23 December 2026 · Reproduce the three [Stage 4 findings](04-test.md), identify their causes and verify each repair against the full suite.

The session used GPT-6.3 Astra with High reasoning. The user confirmed High in chat. Stage 4 used GPT-6.2 Sol with High reasoning. The switch followed the guide because the investigation required tracing API errors through the browser and distinguishing pending edits from saved report data. No further model change was recorded. A selector screenshot was unavailable.

Codex inspected the repository and previous test output, edited TypeScript and tests, ran PowerShell commands, diagnosed failures using Vitest and Playwright, inspected Chrome screenshots and reviewed Git diffs.

## Repairs and decisions

The application at `62c493f` reproduced all three defects. Two separate source controls triggered the same form submission bug. The [debugging report](../docs/05-debugging-report.md) describes each failure and the [defect register](../docs/defects.md) preserves the original steps.

| Fix and diff | Files changed | Decision and regression checks |
| --- | --- | --- |
| DR-01 · `git show 60335f7` | [GitHub adapter](../src/lib/github.ts), [adapter tests](../tests/github.test.ts) | Distinguish a secondary limit from a general 403 using the bounded JSON message when headers are inconclusive. Confirm a 60-second fallback, partial results on later pages and ordinary denials. |
| DR-03 · `git show 8299a2e` | [Workspace](../src/components/workspace.tsx), [browser tests](../tests/e2e/workspace.spec.ts) | Give both source buttons an explicit type so form submission stays available for saving. Verify the saved text after inspecting demo and local-note sources. |
| DR-02 · `git show ad4d189` | [Workspace](../src/components/workspace.tsx), [browser tests](../tests/e2e/workspace.spec.ts) | Store the failed request with the error. A repository key alone cannot distinguish authors, branches, timezones or dates. Check exact failure scope while retaining successful imports for narrower periods. |

## Observed verification

The [before log](logs/05-before.log) and [after log](logs/05-after.log) contain command output excerpts. Browser tests used the local production app and `PLAYWRIGHT_CHANNEL=chrome`. Next telemetry was disabled for the build and browser runs.

| Phase | PowerShell command | Exit | Outcome |
| --- | --- | --- | --- |
| Before | `npm.cmd test -- tests/github.test.ts -t "headerless secondary"` | 1 | Failed · 1 failure, 30 skipped by filter. Received 404 instead of 429. |
| Before | `npm.cmd run test:e2e -- -g "inspecting a\|failed import coverage"` | 1 | Failed · 3 failures across both source controls and the author change. |
| After | `npm.cmd test -- tests/github.test.ts` | 0 | Passed · 31 of 31. |
| After | `npm.cmd run lint` | 0 | Passed. |
| After | `npm.cmd test` | 0 | Passed · 64 of 64 across four files. Includes the 31 adapter tests. |
| After | `npm.cmd run build` | 0 | Passed · Next.js 16.5.3, four static pages generated. |
| After | `npm.cmd run typecheck` | 0 | Passed. |
| After | `npm.cmd run test:e2e` | 0 | Passed · 10 of 10 in 60 seconds. |
| After | `node .local/test-live.cjs` | 0 | Passed · HTTP 200, one page, four matches, zero unlinked commits, complete coverage. |

The live check used a local helper and the approved public DevRecall project on `main`, filtered to the repository owner for 16–22 December 2026 UTC. The log records the exact scope. The helper is local to this workspace.

## Evidence and limits

The [evidence index](README.md), this record, report, register, two logs and four Playwright screenshots accompany the code and test changes. Screenshots use fictional data.

| Browser state | Before | After |
| --- | --- | --- |
| Reopened draft after inspecting a source | [Pending text saved](screenshots/05-before-source-reload.png) | [Saved wording retained](screenshots/05-after-source-reload.png) |
| Project after changing author | [Old timeout](screenshots/05-before-author-change.png) | [Unqueried scope](screenshots/05-after-author-change.png) |

All three registered defects passed regression checks. No tests failed or were skipped in the final full runs. Other browsers and code coverage measurement were not run. Throttling tests used synthetic responses. The fallback depends on GitHub's message wording when headers provide no signal. No live throttling was induced.

Suggested evidence commit — `docs: record Stage 5 debugging results and regression evidence`.

## Original prompt

```text
Continue DevRecall. Read AGENTS.md, docs/defects.md, test results and previous evidence.

Act as a senior debugging engineer.

For each genuine defect:
1. Independently reproduce the failure with deterministic fixtures or controlled browser tests.
2. Explain expected vs actual behavior and identify affected code.
3. Trace the root cause through API data, normalization, time boundaries, browser state or export logic as appropriate.
4. Add or confirm a failing regression test.
5. Implement the smallest maintainable fix.
6. Run the regression test and relevant existing tests.
7. Document the before/after results and remaining limitations.

Prioritize incorrect author attribution, out-of-period activity, duplicate records, unsupported report claims, privacy issues and lost user edits before cosmetic issues.

Investigate date grouping, API pagination, source references, storage migration and CSV output if actual evidence warrants it.

If no defects were found, conduct deeper exploratory testing and measure performance on a large synthetic activity dataset. Do not deliberately introduce defects, invent findings or fabricate failing tests.

Update docs/defects.md and create:
- docs/05-debugging-report.md
- evidence/05-debug.md
- relevant real before-and-after logs

Run the complete validation suite and summarize actual outcomes, verified fixes and unresolved issues. Stop after debugging.
```

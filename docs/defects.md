# DevRecall defects

The [Stage 4 evidence](../evidence/04-test.md) records the original failures against Build commit `7e61038`. The reproduction steps and actual results below describe the behavior before repair. All three regression cases remain active and pass with synthetic data. See the [Stage 5 debugging report](05-debugging-report.md) for root causes and verification.

## DR-01 — Secondary rate limiting is reported as a missing branch

**Severity** — Medium. **Status** — Fixed in `60335f7`.

**Reproduce** — Run `npm test -- -t "aligns headerless secondary rate limiting"`. The fixture returns a public repository, linked author and valid branch reference. The commit-list response is a GitHub-style HTTP 403 message indicating a secondary rate limit. It includes neither a retry time nor a depleted remaining-quota header.

**Expected** — A throttled import with the fallback delay of at least 60 seconds. GitHub documents secondary rate limits as HTTP 403 or 429 with an explanatory message. [GitHub REST rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api#exceeding-the-rate-limit)

**Actual** — The adapter reports HTTP 404 with `branch_unavailable` and no retry delay. The user receives missing-branch guidance even when the ref is valid.

**Affected area** — GitHub failure mapping in [src/lib/github.ts](../src/lib/github.ts). See the [Vitest output](../evidence/logs/04-vitest.log).

## DR-02 — An import failure is shown against a different author

**Severity** — Medium. **Status** — Fixed in `ad4d189`.

**Reproduce** — Run `npm run test:e2e -- -g "failed import coverage belongs to the requesting author only"`. In the public workspace, import the fictional project as `demo-writer` with a mocked timeout. Change the saved author to `another-writer` and inspect the project coverage before importing again.

**Expected** — The new scope shows unqueried coverage until the new author is imported.

**Actual** — The project continues showing the previous timeout and unavailable coverage after the new author has been saved. This can mislead the user about which scope actually failed.

**Affected area** — Per-project failure coverage in [src/components/workspace.tsx](../src/components/workspace.tsx). See the [Playwright output](../evidence/logs/04-playwright.log).

## DR-03 — Opening a report source can save pending wording

**Severity** — Medium. **Status** — Fixed in `8299a2e`.

**Reproduce** — Run `npm run test:e2e -- -g "inspecting a demo source"`. Generate a demo weekly report, type new wording into an entry, click **Demo source** beside the entry, then reload and reopen Reports.

**Expected** — The source opens for inspection. The saved entry retains its original wording unless the user clicks **Save edit**.

**Actual** — Reload restores the pending text as a saved edit. Someone checking evidence can change what the saved draft exports without choosing to save the wording.

**Affected area** — Report entry source controls in [src/components/workspace.tsx](../src/components/workspace.tsx). See the [reload screenshot](../evidence/screenshots/04-source-inspection.png) and [Playwright output](../evidence/logs/04-playwright.log).

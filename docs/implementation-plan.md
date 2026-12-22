# Implementation sequence and readiness

The [architecture](02-architecture.md) describes ownership, the [API contract](api-contracts.md) fixes request limits and the [reporting rules](reporting-and-privacy.md) define the expected results. The IDs below trace to [Stage 1](01-understand.md). All milestones describe future work.

## Stage 3 — Build

At each milestone run applicable lint, TypeScript checking, focused tests and production build. Record commands, actual results, decisions and sanitized captures in the Build evidence. Fix blocking integration errors before proceeding.

| Order | Deliverable and dependencies | Acceptance gate | Requirements |
| --- | --- | --- | --- |
| A | Scaffold Next.js App Router, strict TypeScript, Tailwind, shadcn/ui, Zod and the test harness. Add the responsive shell and a labeled, fixed two-project demo. | Load without credentials, block the network and navigate the demo. Show recorded scope and sources at desktop and 360 px. Save known fixture IDs for later checks. | FR-01, NFR-03, NFR-04 |
| B | Build public project selection, time-window calculation and the server adapter. Reuse the demo's normalized record shape. | With mocked GitHub data verify public eligibility, branch pinning, exact author attribution, range checks, deduplication, partial pages, cancellation, limits and safe error mapping. Inspect request and response fields. | FR-02, FR-03, NFR-01, NFR-02 |
| C | Add the searchable timeline over A and B, with combined filters, sorting, group counts and category rules. | Compare expected IDs and counts for a combined search, check unknown prefixes and distinguish missing coverage from no results. | FR-03, FR-04, NFR-03 |
| D | Add note editing, versioned local storage, preferences and reset controls. Merge notes into C by project and local day. | Create, edit, remove and reload notes. Check optional minutes, malformed storage, quota errors and clear-data behavior. Inspect outgoing traffic for synthetic note markers. | FR-05, FR-09, NFR-01 |
| E | Add all three drafts, persistence, review and export using the shared pure engine. | Follow each entry back to evidence, cancel regeneration after editing, reload and compare all serializers. Check empty and partial results, escaped Markdown and spreadsheet-sensitive CSV. Complete the offline demo journey. | FR-01, FR-06, FR-07, FR-08, FR-09 |
| F | Integrate loading, error and recovery states. Finish accessibility, bounds, safe rendering and README setup, demo and limitations. | Run a production build and a keyboard-only demo from selection to download. Verify focus, narrow layout, safe source links and late-response handling. Save Build evidence and stop. | NFR-01, NFR-02, NFR-03, NFR-04 |

## Later verification and delivery

- **Test** — Map the Stage 1 IDs to Vitest unit and mocked adapter suites and Playwright browser journeys. Exercise both DST transitions, date edges, rewritten heads, shared SHAs, missing identities, failure on the last page, stale drafts, storage resets, export escaping and offline use. Check caps at, below and above limits. Use fixed clocks and fictional expected source sets. Record pass, failure and skip counts. Attempt a separate approved public smoke test when available.
- **Debug** — Reproduce observed defects with fixtures, preserve failing assertions, implement small fixes and rerun the suite. Prioritize disclosure, attribution, missing warnings and lost edits. Use exploratory testing when no defects are observed.
- **Review** — Start with an independent read-only review. Present severity, evidence and release blockers. Apply only approved fixes, then repeat the checks.
- **Deploy** — Verify a locked clean install, build, full validation, request budgets, log settings, throttling and secret hygiene. Review license and obtain approval before publication or Vercel deployment. Verify the deployed workflow only after deployment.
- **Automate** — Deliver FR-10 and NFR-04 with locked CI, a shared-engine daily or weekly CLI and optional weekly artifact. Compare repeated fixture bytes, reject ambiguous scope and test missing inputs, throttling and date changes. Resolve the previous full local week from an explicit run instant and selected timezone. Keep schedule activation and remote pushes subject to approval. Record local and remote outcomes independently.

## Assumptions and risks

| Assumption or risk | Planned response |
| --- | --- |
| Public visibility cannot identify employer ownership. | Require explicit eligibility confirmation and use synthetic fixtures for demonstrations. |
| Anonymous quotas and the page limit can hide matches on busy branches. | Preserve warnings and valid rows, offer narrower dates and pause serial requests on throttling. |
| Delayed or rewritten history changes a rerun. | Display the pinned head and committer-date rule. Keep old drafts until replacement is confirmed. |
| Users may lose browser data or exceed storage limits. | Show save status, preserve failed edits in memory and support local exports. |
| Server deployment limits and spreadsheet interpretation vary. | Verify host settings and target spreadsheet behavior before claiming release readiness. |

## Go/no-go for Build

- [x] All Stage 1 requirements have a delivery milestone and observable acceptance criteria.
- [x] Import eligibility, account matching, calendar semantics, bounds and partial coverage are specified.
- [x] Source retention, draft replacement, local clearing and export behavior have explicit rules.
- [x] The initial demo and mocked import can be built without credentials or live data.
- [ ] Before a public release, verify the implementation against the above gates and resolve release blockers.

**Recommendation** — Go for the scoped Build stage on the next instruction. Keep public release and scheduling pending their own verification and approval.

# Stage 2 — Plan

- **Date** — 2026-12-22 (workspace date)
- **Objective** — Design a bounded public import and explainable, editable reports that preserve evidence.
- **Model and effort** — GPT-6.3 Astra from the session, High confirmed by the user. The guide recommends this combination for reasoning about identity, calendar boundaries, privacy and failure handling. The previous stage used GPT-6.2 Sol with Medium effort. No further switch was reported during Plan.
- **Starting point** — Stage 1 commit `751e50f`. The original lifecycle guide is a local input. The prompt is reproduced below.
- **Capabilities** — Repository inspection, terminal commands, GitHub documentation lookup, Markdown editing, diagram rendering, screenshot inspection and diff review.

## Decisions and files

| File | Outcome |
| --- | --- |
| [Architecture](../docs/02-architecture.md) | Browser-local drafts, shared deterministic TypeScript modules, two Mermaid diagrams and the trade-offs of LLMs, hosted storage and OAuth. |
| [API contract](../docs/api-contracts.md) | Anonymous allowlisted reads, linked author IDs, pinned branch heads, 31-day scopes, five pages per project and partial results. Includes links to the GitHub references consulted. |
| [Reporting and privacy](../docs/reporting-and-privacy.md) | Committer-time grouping in local calendar days, Monday default with Sunday option, explicit notes and durations, preservation of edits, local reset and safe export rules. |
| [Implementation plan](../docs/implementation-plan.md) | Build sequence, test gates, risks, later CLI work and go/no-go checklist. |
| [Evidence index](README.md) and this record | Stage 1 commit, Stage 2 prompt, evidence and verification. |

The bounded query filters authors locally on the server so unmatched accounts can be counted. A high-volume branch may exhaust the page budget before a selected author's work appears. Display limited coverage and offer a narrower range. Public visibility still requires user confirmation of project eligibility. Numeric limits are design choices pending implementation tests.

## Verification

| Check | Status | Result |
| --- | --- | --- |
| `git status --short --branch`, `git log -3 --oneline`, `git diff --stat`, Get-Content and rg | Passed | Exit 0. Reviewed instructions, Stage 1 requirements and evidence, the guide and starting history. |
| Local renderer discovery and npm cache listing | Failed | Exit 1 for the combined tool lookup and each cache query. No mmdc command was found and the sandbox denied access to the npm cache. |
| Temporary `npm.cmd install` of mermaid@11 and playwright-core@1 with lifecycle scripts disabled | Passed | Exit 0 in an isolated temporary directory after escalation. No project dependencies were added. |
| Node, Mermaid and Playwright with headless Chrome | Passed | Exit 0 for both rendering runs. First capture had clipped labels. Adjusted the capture font and SVG label settings, rendered again and visually inspected both final captures. |
| `node -` with inline documentation assertions | Passed | Exit 0. Checked all 14 requirement IDs, prompt equality, links, fences, two payloads and New York's 23- and 25-hour date examples. [Sanitized output](logs/02-plan.log) |
| Application checks and live import | Skipped | Plan is documentation only. No app, GitHub activity or live credentials were needed. |

[Components and trust boundaries](screenshots/02-architecture.png) · [Import sequence](screenshots/02-import.png)

The screenshots show the actual diagrams rendered from the architecture document. A selector screenshot and Codex conversation capture were unavailable. The user's effort confirmation is recorded above. No runtime performance or time savings were measured.

**Proposed commit** — `docs: design activity pipeline and traceable reporting architecture`. Record the new hash in a later evidence update.

## Original Stage 2 prompt

```text
Continue DevRecall. Read AGENTS.md, docs/01-understand.md and the evidence documents.

Act as a senior software architect. This is the Plan stage; do not implement application code yet.

Design a maintainable Next.js App Router application using TypeScript, Tailwind CSS, shadcn/ui, GitHub REST API, Zod, Vitest and Playwright.

Define:
1. Architecture: client pages/components, server GitHub adapter, pure normalization/filtering/report modules and browser-local storage.
2. Data models: workspace, project, Git activity, manual note, reporting scope, summary entry, source reference, coverage status, export and preferences.
3. Activity ingestion: validate public GitHub repository coordinates, select branch and author, request bounded date ranges, paginate with explicit limits, normalize commit metadata, deduplicate using repository+commit identity and preserve source links.
4. Attribution: use available verified GitHub account identifiers; do not silently substitute author names or email addresses. Define unmatched authors and incomplete results.
5. Date handling: choose clear author/committer timestamp semantics, display timezone, start/end boundaries and week-start preference; document limitations of rewritten history, branch coverage and delayed commits.
6. Categorization: deterministic conventional-commit heuristics with an Other fallback. Never infer effort, quality, intent or completion beyond evidence.
7. Report generation: group activity and manual notes, link each entry to source evidence, preserve user corrections, allow explicit blockers/next steps and manual hours only.
8. Local storage: version and validate settings, notes and drafts; handle malformed storage, reset and clear-data actions. Do not transmit personal notes to the GitHub adapter.
9. UI: dashboard, project manager, searchable timeline, note editor, report builder, report preview/export and settings.
10. Error handling, accessibility, privacy, performance limits, test plan, deployment and automation.

Only request allowlisted GitHub API endpoints with validated identifiers. Do not fetch arbitrary user-entered URLs, execute repository code or expose credentials. If using an optional server-side GitHub token, require least privilege, public-repo checks and safe logging. Avoid collecting author email or full source code. Handle API rate limits and make limited coverage visible.

Compare deterministic templates versus LLM summaries, browser storage versus a hosted database and public-only imports versus OAuth. Keep the MVP small and explain trade-offs.

Create:
- docs/02-architecture.md (with Mermaid diagrams)
- docs/implementation-plan.md (milestones and acceptance criteria)
- docs/api-contracts.md
- docs/reporting-and-privacy.md
- evidence/02-plan.md

Finish with architecture, assumptions, implementation sequence, risks and a go/no-go checklist.
```

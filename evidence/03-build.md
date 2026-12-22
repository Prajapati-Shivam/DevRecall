# Stage 3 — Build

- **Date** — 2026-12-22, workspace date.
- **Model** — GPT-6.2 Sol, Medium reasoning confirmed by the user. This matches the guide's recommendation for full-stack implementation.
- **Objective** — Deliver the runnable DevRecall MVP from the planned architecture.
- **Starting commit** — `835edce` (Plan).

## Milestones

| Milestone | Delivered |
| --- | --- |
| A. Shell and demo | Next.js App Router and Tailwind, a shadcn-style Button built on Radix Slot and CVA, Lucide icons, responsive workspace navigation and a bundled fictional fixture. |
| B. Import | Strict Zod request and response contracts, anonymous public metadata, exact repository and author IDs, pinned branch head, bounded pagination and visible coverage. |
| C. Timeline | Project and day ordering, search, combined filters, source inspection and convention-based categories. |
| D. Notes | Local notes including blockers and next steps, optional explicit minutes, validated versioned storage, revision checks and clear-data controls. |
| E. Reports | Editable daily, weekly and timesheet drafts, source references, text clipboard, and Markdown, plain text and CSV downloads. |
| F. Reliability | Safe metadata projection, escaped exports, retry guidance, responsive layouts, save feedback, documentation and smoke checks. |

Application files are under `src/app`, `src/components` and `src/lib`. Root configuration and the lockfile define the toolchain. `tests/build-smoke.test.ts` carries focused report and adapter checks. [Local setup](../README.md)

The app uses static demo dates to keep outcomes repeatable. The browser keeps fetched timelines in memory and saves only settings, notes and reviewed drafts. The Build smoke suite covers mocked GitHub pagination. Public import against a live repository awaits an approved target. Full test coverage, deploy configuration and CLI automation belong to later stages.

## Verification

Codex inspected the repository and lifecycle files, edited the application and evidence, installed locked dependencies, ran terminal checks and inspected staged changes. Validation was run on the integrated MVP rather than after every intermediate file group.

- `npm.cmd install --no-fund --no-audit` completed with exit 0. The dependency install reported an ESLint 9 deprecation.
- `npm.cmd run typecheck` passed with exit 0.
- First lint run exited 1 because a React ref was read while rendering. Moved the read to the clear-data handler and corrected the anonymous PostCSS export. The rerun passed with exit 0.
- `npm.cmd test` passed 2 of 2 tests, covering DST boundaries, source-linked export, spreadsheet field encoding and partial mock import.
- Both `npm.cmd run build` attempts exited 0. The final build generated a static app shell and dynamic activity route.
- The production app rejected malformed import input with HTTP 400. The first Playwright run exited 1 on an exact Format label locator. Scoped the selector to the draft form, then reran against the rebuilt app. Exit 0 with offline search, note entry, standup editing, weekly generation and CSV download. Checked the downloaded text, 360 px page width, reload persistence and clear-data behavior. [Sanitized command results](logs/03-build.log)

[Demo timeline](screenshots/03-timeline.png) · [Edited standup](screenshots/03-standup.png) · [Weekly draft](screenshots/03-weekly.png)

No selector screenshot was supplied. Model and effort are recorded above. Next.js generated its own local guidance in AGENTS.md during development. That generated block was excluded from the stage commit.

**Commit** — `feat: build DevRecall workspace and traceable reporting`

## Original Stage 3 prompt

```text
Continue DevRecall. Read AGENTS.md, requirements, architecture, API contracts and implementation plan.

Act as a senior full-stack developer. Implement the approved MVP using Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui and Zod.

Build in small, verifiable milestones:

A. Application shell and demo
- Modern developer-productivity dashboard with navigation for Timeline, Reports, Projects and Settings.
- Built-in original synthetic demo workspace that works without network access or a GitHub token.
- Responsive light/dark interface, accessible controls, useful empty/loading/error states.

B. Public GitHub integration
- Add/remove selected public repositories.
- Select branch, author, date range and timezone; provide clear scope and coverage.
- Fetch commit metadata via validated, bounded server-side requests to GitHub.
- Handle missing repositories, private repositories, empty results, rate limits, timeouts, pagination and partial data.
- Normalize and deduplicate by stable identity. Preserve safe source links.
- Do not fetch diffs, file contents or private repositories; exclude author email from responses.

C. Work timeline
- Group commits and notes by day and project.
- Search, filter and sort by project, date and category.
- Classify commits using deterministic conventional-commit rules and an Other fallback.
- Show accurate activity counts and clearly distinguish manual notes.
- No productivity scores or inferred time worked.

D. Manual work notes
- Add, edit and remove notes for testing, meetings, blockers, research and other non-Git tasks.
- Allow optional explicit durations, blockers and next steps entered by the user.
- Keep notes and draft edits local to the browser. Include clear-data/reset controls.

E. Report builder
- Daily standup, weekly work summary and timesheet-description formats.
- Generate evidence-based drafts for the selected period and projects.
- Preserve source references and editable text, indicate missing/partial data.
- Never invent completed work, hours, planned work or blockers.
- Copy to clipboard and export Markdown, plain text and CSV. Safely encode CSV fields including formula-like input.

F. Reliability and polish
- Versioned validated local storage, safe rendering of untrusted commit messages and notes, safe links, bounded input sizes and useful errors.
- No telemetry, third-party AI API or private GitHub access.
- Use real results only; demo data must be visibly identified.

Keep GitHub integration, pure normalization/reporting code and UI components separate. Do not introduce unrelated features.

After each milestone run applicable lint, typecheck, tests and production build. Fix implementation-blocking errors and capture real results.

Update README.md with setup, optional environment configuration, demo and limitations.
Create evidence/03-build.md with implemented features, decisions, commands and actual checks.

Stop after the MVP is runnable. Full systematic testing is Stage 4.
```

# Stage 1 — Understand

- **Date:** 2026-12-22 (workspace date)
- **Objective:** Define the developer's recall problem, measurable MVP requirements and reporting boundaries.
- **Actual model and effort:** GPT-6.2 Sol, Medium, as reported by the user from the Stage 1 selector.
- **Selection rationale:** Matches the guide's recommendation for product discovery and requirements writing. No model change was reported.

## Decisions

- Scoped public GitHub imports and local notes cover recorded changes and work that Git misses. Each generated activity statement carries a commit or note reference. User-edited text keeps the original provenance and is identified as edited.
- Coverage belongs in the timeline and report. A capped query, unmatched attribution and a successful empty query have different meanings for someone drafting an update.
- The MVP uses deterministic templates and browser-local persistence. LLM rewriting and a hosted notes store would add data disclosure and complexity outside this scope.
- Defined a repeatable fixture comparison for elapsed time, manual actions and report accuracy. Numeric results will require execution against a runnable MVP.
- Proposed confirmation before replacing edited drafts and before clearing local data. The Plan stage will specify timestamp semantics, week defaults and numeric import caps.

## Files and Codex capabilities used

- `AGENTS.md` defines lifecycle scope, coding conventions, privacy, tests and evidence rules.
- `docs/01-understand.md` contains the user workflow, MVP scope, acceptance criteria and fixture comparison protocol.
- `evidence/README.md` indexes stage records and explains how to capture and sanitize artifacts.
- `evidence/01-understand.md` preserves the Stage 1 prompt and records decisions and verification.

Codex inspected the working tree and history using the terminal, read the lifecycle prompt, requested runtime metadata from the user, edited Markdown files and checked the documentation against the Stage 1 request.

## Verification and artifacts

| Check | Status | Observed result |
| --- | --- | --- |
| `git status --short --branch`, `git log -8 --oneline`, `git ls-files`, `git rev-parse --show-toplevel` | Passed | Exited 0. Confirmed the repository root, initial commit `42607f2`, tracked README and untracked lifecycle guide. |
| PowerShell acceptance ID, prompt and link checks | Passed | Exited 0. Confirmed 10 functional and 4 non-functional criteria with unique IDs, verbatim prompt text and working relative Markdown links. |
| Initial `git add` in the default sandbox | Failed | Exited 1 because the sandbox denied access to `.git/index.lock`. Staging requires the Git write escalation. |
| `git add` with Git write escalation | Passed | Exited 0. Staged the four intended documentation files. Git reported Windows line-ending normalization warnings. |
| `git diff --cached --check`, `git diff --cached --stat`, `git diff --cached` | Passed | Exited 0. Reviewed the four-file staged diff and found no whitespace errors. |
| Application lint, typecheck, tests and production build | Skipped | The repository had no application or validation commands at Stage 1. |
| Fixture workflow comparison | Not run | The protocol is documented. Measurements require a runnable app and a fixed fixture. |

Prompt and selector screenshot, Codex output capture and separate logs were unavailable when this evidence was drafted. Model and effort were supplied directly by the user. Stage 1 outcomes are documented here. The commit ID will be recorded in a later evidence update or final summary.

**Proposed commit** `docs: define DevRecall requirements and reporting boundaries`

## Original Stage 1 prompt

```text
We are building DevRecall, a solo project for a Codex challenge covering eight software development lifecycle stages.

DevRecall solves a problem I experience as a working software developer: remembering work completed across projects for daily standups, timesheets and weekly reports. Git history is useful but scattered, and not all work appears in commits.

Act as a product analyst for the Understand stage.

Proposed MVP:
- Public GitHub repository commit activity with explicit author, branch and date filters
- Searchable daily and weekly activity timeline organized by project
- Commit categorization and source references
- Manual notes for meetings, debugging, testing, blockers and planned work
- Editable standup, weekly progress and timesheet-description drafts
- Markdown, plain-text and CSV exports
- Locally saved preferences and notes
- Built-in synthetic demo workspace
- Automated weekly digest generation

Define the problem statement, primary users, pain points, current workflow and desired user journey. Separate MVP, non-goals and stretch goals. Write user stories, functional/non-functional requirements and measurable acceptance criteria.

Address these constraints:
- No unsupported claims about productivity or hours worked.
- Every generated statement must be traceable to imported Git metadata or a user-confirmed note.
- Do not infer blockers, next steps or meetings from silence or commit counts.
- Do not access private or employer repositories, collect source code or monitor computer activity.
- Keep personal notes local to the browser and do not send them to a third-party AI API.
- Use synthetic data for public screenshots and testing.
- Treat incomplete Git data honestly.

Suggest a reproducible way to measure the time or manual steps required to prepare a work summary from a demo fixture; do not invent research findings or measurements.

Create:
- AGENTS.md
- docs/01-understand.md
- evidence/README.md
- evidence/01-understand.md

AGENTS.md must define coding conventions, privacy rules, test requirements, evidence rules and a requirement to stop at the current stage.

Do not implement application code. End with a requirements summary, questions/assumptions and proposed Git commit.
```

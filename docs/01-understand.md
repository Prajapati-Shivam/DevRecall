# Stage 1 — Understand DevRecall

## Problem and users

Developers preparing standups, weekly updates or timesheet descriptions reconstruct their work from commit histories across repositories and from personal notes. Switching sources takes time, important non-Git work is easy to miss, and statements assembled from memory can be difficult to verify.

The primary user is a developer who prepares their own updates across one or more projects. The initial audience uses explicitly selected public GitHub repositories or the fictional demo. A team lead or timesheet reviewer may receive an exported update after the developer reviews it. The project is based on the developer's stated experience. No interviews, usage study or baseline measurements have been conducted.

## Workflow

| Today | With DevRecall |
| --- | --- |
| Identify the date range and look through commit histories for each project. | Open the fictional demo or select public repositories, branch, exact GitHub author, dates and timezone. |
| Work out which activity belongs to the author and reporting period. | Inspect coverage, search and filter the timeline, and open source references. |
| Search scattered notes or rely on memory for meetings, testing and blockers. | Add a local note with the project and date, and explicitly supply blockers, next steps or duration when relevant. |
| Rewrite the material for each audience and check it against the original records. | Generate a draft, inspect its sources, edit and explicitly copy or export the reviewed text. |

## Product scope

**MVP.** A public GitHub import with explicit scope, a searchable and categorized timeline, local work notes, editable daily standup, weekly progress and timesheet-description drafts, visibly traceable sources, Markdown/plain-text/CSV exports, clipboard copying, local preferences and data clearing, and an offline-capable fictional demo workflow. The lifecycle MVP also includes a reusable digest command and an optional weekly artifact workflow delivered in Automate. The browser workflow can be used without the CLI or scheduling.

**Non-goals.** Private or employer repository access, background monitoring, source code or diff collection, Git author email retention, telemetry, accounts, cloud note storage, sending notes to a third-party AI API, automatic sharing or timesheet submission, inferred hours and productivity scoring.

**Stretch goals.** Explicit local-only Git metadata import after the core workflow is verified. Additional providers, device sync and AI rewriting would require separate scope and privacy decisions.

## User stories and acceptance criteria

| ID | User story and functional requirement | Acceptance check |
| --- | --- | --- |
| FR-01 | As a developer trying the app, I can explore a fictional demo without an account or token. | With the app loaded and external network calls blocked, open the labeled demo, filter activity, add a note and generate and export a report. The demo sends zero external requests. |
| FR-02 | As a developer importing activity, I can select a public repository, branch, exact GitHub account, inclusive local start and end dates, and timezone. | A fixture includes a second branch, a lookalike display name, an unmatched author and timestamps at both date boundaries. Return only matching activity within the selected branch and local dates. Dedupe repeated commits within a repository. Preserve distinct project records if the same commit SHA appears in multiple selected repositories. |
| FR-03 | As a developer checking recall, I can see when the imported scope is incomplete. | Simulate a capped or interrupted import. Keep available records and show the affected scope and reason in the timeline and generated draft. Distinguish an empty successful query from unavailable, truncated and unmatched data. |
| FR-04 | As a developer working across projects, I can find relevant commits and notes by date, project, category and search text. | In a seeded two-project timeline, apply combined filters and check visible rows, counts and grouping against the expected subset. Classify conventional feature, fix, refactor and docs prefixes consistently and use Other for unrecognized messages. Display notes and imported commits with distinct labels. |
| FR-05 | As a developer whose work extends beyond Git, I can create, edit and delete personal notes and explicitly record blockers, next steps or duration. | Add a meeting note and a testing note with a user-entered duration, reload, and check both. Edit one and delete the other, reload again and confirm the changes. Hours are optional and any displayed duration is labeled as user-entered. |
| FR-06 | As a developer preparing an update, I can generate and edit standup, weekly progress and timesheet-description drafts for selected periods and projects. | Generate all three formats from a fixed scope. Check that every generated activity statement references a source in that scope, empty inputs produce an explicit empty state, and no blocker, plan, meeting, effort, hours or unsupported completion is inferred. Identical inputs and configuration produce identical generated text and references. |
| FR-07 | As a developer reviewing a draft, I can verify sources and preserve edits. | Follow an imported entry to its commit and a manual entry to its local note. Edit a statement and verify it is identified as user-edited while its original references remain visible. Reload the page, request regeneration and cancel draft replacement. Existing edits remain available. |
| FR-08 | As a developer sharing a reviewed summary, I can copy text and export Markdown, plain text and CSV. | Compare the copied and exported content with the reviewed draft, including relevant source references, explicit durations and coverage. A CSV round trip preserves quotes, commas and line breaks, and formula-like text is exported in a form treated as text by supported spreadsheets. |
| FR-09 | As a developer using shared hardware, I can review and clear locally saved data. | Persist notes, preferences and draft edits across reloads. Clear data after confirmation, reload and verify the saved data is gone. Invalid or incompatible storage surfaces a recovery message and the rest of the app still opens. |
| FR-10 | As a developer preparing a recurring summary, I can run a digest for an explicit scope and review its coverage and sources. | In Automate, run the same fixture command twice and compare output bytes. The Markdown includes scope and references, and reflects missing data. The optional weekly workflow creates a reviewable artifact from approved public or synthetic data after approval. |

## Non-functional requirements

| ID | Requirement | Acceptance check |
| --- | --- | --- |
| NFR-01 | Privacy and request scope | Inspect the adapter's outgoing request log with synthetic inputs. Requests use allowlisted GitHub endpoints, reject arbitrary URLs and stop when repository access is ineligible. No file, diff or private commit requests are issued. No email appears in normalized data, API responses or exports. Browser network inspection confirms personal note text and draft edits stay local. |
| NFR-02 | Bounded imports and actionable failures | Enforce finite documented caps on page count, date range and request duration. Fixtures at each bound stop predictably and report affected coverage. Provide a recovery action for common rate-limit, timeout, missing repository and storage errors. The Plan stage will set the numeric bounds. |
| NFR-03 | Accessible, responsive workflow | At a narrow 360 CSS-pixel viewport and at desktop width, carry out the main demo workflow with standard controls and without horizontal page scrolling. Verify keyboard navigation, accessible names, visible focus and textual announcements for errors and coverage. |
| NFR-04 | Reproducibility and safe evidence | Validate import and reporting behavior against version-controlled fictional fixtures with fixed dates, timezone and expected source IDs. Record observed results. Use synthetic data in public screenshots and tests. |

## Reporting boundaries

- A commit is evidence of a recorded change within the requested view of Git history. Commit count does not measure effort, hours, productivity, quality or project completion.
- Use the exact selected GitHub account where account attribution is available. Never substitute display names or Git email addresses. Surface records that cannot be attributed through the available metadata as a coverage limitation when detected.
- Preserve provenance when a draft is edited. The application can identify text supplied by the user and show related source references. Only the user can confirm what their edits claim. Where an underlying note was removed, identify the unavailable reference.
- Derive blocker, meeting and next-step entries only from explicit notes or user edits. Show duration only when the user supplies it. A timesheet description can contain activity with no duration.
- Include branch, period, timezone and coverage in reports. Git history can miss other branches and repositories, uncommitted work, manually recorded work, and work obscured by delays or rewritten history. Display a successful empty result as no matching activity observed within the selected scope.

## Reproducible comparison

1. Freeze a fictional fixture with two projects, a fixed reporting week and timezone, conventional and uncategorized commits, unmatched author data, partial coverage, and notes for testing and a meeting. Build an answer key with required facts, required source IDs and a coverage disclosure. Use equivalent variants with the same structure and workload if repeating the comparison.
2. With the same task brief and supplied source material, prepare an equivalent reviewed weekly update using fixture Git history and notes in an editor, then using DevRecall, or reverse the order. Include the same verification and export requirements in both conditions. Counterbalance order across repeats or participants where feasible and use separate fixture variants to reduce recall effects.
3. Start the timer with the task brief open and inputs ready. Stop when the reviewed Markdown is saved. Count source openings, search/filter actions, material edits and export/save actions using the same definitions in both conditions. Record environment, fixture version, order, elapsed seconds, counts and any assistance or interruption.
4. Score each report against the answer key for missing facts, source mismatches and unsupported claims. Report raw observations and order effects, along with sample size and any reliability limitations. Stage 1 defines the protocol. Measurements are pending a runnable implementation.

## Assumptions for planning

- Reporting dates describe calendar days in the chosen timezone. Plan will specify timestamp semantics, daylight-saving handling and the default week start.
- Saved notes and edits are available on the browser profile and origin that created them. Clearing local data is a user action that requires confirmation.
- The weekly workflow remains optional and requires explicit approval before it is enabled. Live verification will require a public repository approved for use.

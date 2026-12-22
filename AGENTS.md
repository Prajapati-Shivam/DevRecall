# DevRecall contributor instructions

## Lifecycle scope

- Work on the stage requested for the current session. Read the relevant prompt, prior decisions and evidence before making changes. Stop after recording evidence, reviewing the staged changes and committing the current stage. Begin the next stage in a subsequent session or on the user's next instruction.
- Keep changes scoped to that stage. Understand and Plan produce documentation. Systematic testing, defect fixes, independent review, deployment and automation each have their own stage.
- Obtain explicit approval before applying Stage 6 product fixes, pushing to a remote, enabling public sharing, deploying, enabling scheduled workflows or adding credentials.

## Coding conventions

- Use TypeScript with strict checking when implementation begins. Keep UI, GitHub request handling, local persistence and deterministic reporting separate. Share normalization and reporting logic between the web app and any CLI.
- Validate external data and browser storage at their boundaries. Prefer small, typed functions, stable identifiers and explicit error and coverage states. Render imported text as text and validate source links.
- Use keyboard-operable, labeled controls with visible focus. Give loading, empty, error and partial-data states distinct messages.

## Privacy and reporting

- Import explicitly selected public GitHub repositories through validated, allowlisted endpoints. Never request private or employer repositories, source files, diffs or arbitrary URLs. Drop Git author emails from imported data and keep credentials out of the client, logs and commits.
- Keep personal notes, preferences and draft edits local to the browser. Do not send them to external services. Collect no telemetry or computer activity. Use only explicitly selected local notes files if a CLI later supports them.
- Preserve a commit or note reference for each generated activity statement. Mark edited text and explicit user input. Never infer hours, productivity, blockers, meetings, plans or completion from Git metadata, activity counts or missing activity. Show incomplete coverage with the affected scope and reason.

## Tests and evidence

- Use synthetic fixtures and mocked network responses for repeatable tests. Run the lint, typecheck, automated tests and production build applicable to the stage once those commands exist. Record exact outcomes, including failures and skips. Use only approved public data for live smoke tests.
- Give each stage an evidence document with its original prompt, verified model and effort, decisions, file list, commands and outcomes, limitations and links to genuine artifacts. Record commit IDs after they exist, in a later evidence update or final summary.
- Use fictional content in shared screenshots and logs. Remove credentials, personal identifiers, employer activity and confidential material before saving or staging artifacts. Review the staged diff and commit only intended stage files.

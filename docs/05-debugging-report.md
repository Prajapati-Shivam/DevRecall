# Stage 5 — Debugging report

The investigation started at `62c493f`. The [reproduction log](../evidence/logs/05-before.log) captures the failed GitHub test and three failed browser checks with fictional data. The two source controls shared a single cause.

## DR-01 · A valid branch looked unavailable during throttling

The adapter resolved a public repository, the selected GitHub account and an exact branch head. The first commit page returned a 403 with a secondary-limit message. The response lacked the two headers checked by the adapter. The generic denial handler used the commit-list lookup's fallback code, `branch_unavailable`, yielding a 404.

The [GitHub adapter](../src/lib/github.ts) now checks the bounded JSON message for a secondary rate limit when a 403 lacks header evidence. The existing delay calculation supplies 60 seconds in that case. A recognized limit before the first page yields a 429. A limit after a successful page preserves those commits with partial coverage and retry guidance. Empty, plain-text and unrelated JSON denials retain the existing unavailable response. The adapter returns only the mapped error fields.

The regression fixtures cover the original response, a secondary limit with primary quota remaining and unrelated 403 bodies. A future change in GitHub's message wording could affect the fallback when no rate-limit headers are present.

## DR-02 · A prior author's timeout followed a new selection

A timeout for `demo-writer` was still visible after saving `another-writer`. Playwright confirmed the new author had been written to browser storage. The project key identified the repository, and only successful snapshots carried query details. The error path could therefore display the old message for any new scope on that repository.

The [workspace](../src/components/workspace.tsx) now retains the validated request alongside a failed import, including network failures. The project must match the original branch, author, timezone and exact dates before displaying that error. An unattempted scope shows unqueried coverage. Successful imports can still cover narrower periods. The coverage helper feeds Projects, Timeline and newly generated drafts. Existing saved reports retain their historical coverage.

[Before changing the error handling](../evidence/screenshots/05-before-author-change.png) · [After the fix](../evidence/screenshots/05-after-author-change.png)

## DR-03 · Source inspection persisted a pending edit

Changing the first demo entry and opening **Demo source** made the pending text survive reload. A second test saved one wording, typed another and opened **Local note**. The preview switched to the pending text even when the user canceled the note dialog.

Both controls were buttons inside the entry form. Clicking them ran the source handler and triggered the form's default submit action. Both now declare `type="button"`. **Save edit** retains the submit action. Browser checks compare the preview with saved wording and reload the draft to confirm persistence. Pending edits remain local to the open form until explicitly saved.

[Reload before the fix](../evidence/screenshots/05-before-source-reload.png) · [Reload after the fix](../evidence/screenshots/05-after-source-reload.png)

## Verification

See the [stage record](../evidence/05-debug.md) for commands, commit IDs, suite totals and remaining verification limits. The [defect register](defects.md) retains the original reproduction instructions.

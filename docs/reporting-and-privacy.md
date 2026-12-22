# Reporting and privacy rules

These rules govern the [import contract](api-contracts.md), browser reports and future CLI. They define expected behavior for implementation and testing.

## Calendar and attribution

1. Resolve the explicitly entered GitHub login to a numeric account ID. Require the commit's top-level linked author ID to match it. Treat an unlinked account as unmatched and a different linked ID as out of scope. A matching name, email, committer, co-author trailer or signature status cannot establish that link. Account association alone cannot establish who physically wrote the code.
2. Group by the UTC instant in `commit.committer.date`, converted to the selected zone. The author identifies whose activity to include. The committer timestamp identifies when the recorded revision belongs in this timeline. Display that choice beside scope. Authorship, work, merge and push dates can differ. Skip missing or invalid committer timestamps with a coverage warning.
3. Suggest the browser zone and require a valid selection. Default weeks to Monday with a Sunday option. With a timezone-aware calendar library, find the first instant of the start date and the first instant of the day after the end date. Include the start and exclude the latter instant. Advance calendar dates, never fixed 24-hour durations. Reject a requested date skipped entirely by a local time transition. Use the earlier occurrence of repeated midnight.
4. Request GitHub's since one second before the lower instant and until at the exclusive upper instant. Recheck every returned instant against the exact interval before counting unmatched authors or selecting records. The padding tolerates boundary differences. Report traversal coverage for the returned GitHub view only. Upstream time filtering, unusual Git clocks, delayed pushes, rebases and force pushes can omit or move evidence. [GitHub commit filters](https://docs.github.com/en/rest/commits/commits#list-commits)
5. Notes use their chosen calendar date directly. Changing timezone preserves that date and triggers fresh Git scope selection. Apply the Git author filter only to commits. Include personal notes for selected days and projects and label them separately.

For New York on 2026-03-08 the interval is [05:00 UTC on March 8, 04:00 UTC on March 9). A commit at the latter instant belongs to March 9. For 2026-11-01 the interval is [04:00 UTC on November 1, 05:00 UTC on November 2). Test both occurrences of the repeated local hour.

## Normalization and evidence

- Deduplicate candidates by numeric repository ID and full SHA across pages. Ignore identical repeats. Exclude conflicting copies with a warning. Keep distinct projects even when a fork shares a SHA. The selected head includes reachable history, which may include merged branches. Other heads and uncommitted work can be missing.
- Retain the trimmed first subject line only. Strip control characters, mask email-like text before truncation and cap at 240 Unicode code points. Flag truncation or redaction beside the source. Show an empty subject as “No subject” with its reference. Drop bodies, raw author/committer identities, verification payloads and unrelated fields on receipt.
- Recognize a leading feat, fix, refactor or docs token case-insensitively, optionally followed by a nonempty parenthesized scope and an optional breaking-change exclamation mark, then a colon, space and nonempty description. Map to feature, fix, refactor and docs. Everything else maps to other. Preserve the sanitized subject, including revert or merge wording. A category describes a prefix only.
- Link imports to https://github.com/{owner}/{repo}/commit/{sha} using validated segments. Revalidate persisted sources before display. Use local note ID and revision for notes, and fixture IDs for demo evidence. Render text literally and avoid auto-linking subjects or loading embedded content.

## Draft lifecycle

| Format | Selection and grouping |
| --- | --- |
| Daily standup | One chosen day. Group observed activity and notes by project. Include blockers and next steps only from corresponding explicit note kinds. |
| Weekly progress | Seven calendar days starting on the preferred weekday. Group by project, then day. Retain source references for each entry. |
| Timesheet description | Selected interval within the 31-day bound. Group by day and project. Show minutes only beside the note that supplied them, labeled user-entered. Leave missing durations blank. |

Generate one entry per selected source. Use a fixed section order, ascending ISO day, canonical project key and stable source ID as tie-breakers within each format. Use fixed headings, normalized line endings and no generation clock in report content. Include scope, branch heads where known, author selection, zone, period and per-project coverage. Carry warnings through empty and note-only results. Never infer that someone finished a task, attended a meeting, worked particular hours, was blocked or made plans from a commit.

Preview original and edited wording together. Editing sets a user-edited label while retaining the source. Require an explicit note for added factual claims, blockers, plans or durations. Validate note text and edits at 1–2,000 code points and optional duration at 1–1,440 integer minutes per note. Do not parse free text into hours. Skip empty sections and show a clear empty state when there are no sources.

Persist changes on explicit save and show save status. Regenerate into a candidate while keeping the previous draft. Require explicit confirmation before replacement, retain the old draft on cancellation or failed save and flag outdated references when a note revision changes. Removing a note or project warns that existing drafts may retain its text. Mark missing references unavailable and keep edited text accessible. Clear all data removes these snapshots too.

## Local data and sharing

- Store a single DevRecall-owned JSON envelope with schema version, revision and separate demo and public workspaces. Validate on load and before save. Migrate only recognized versions after successful conversion and validation. On invalid or future data, preserve the original, offer a confirmed reset and allow temporary use in memory. Never silently replace an unreadable snapshot.
- Bound each workspace to five selected projects, 500 notes and one active draft. On quota or access errors keep the current edits available, warn that reload can lose them, and offer local export or retry. Serialize writes with a same-origin Web Lock where available. Recheck revision inside the lock, reject stale saves and offer reload or export. Without locking, warn that concurrent editing is unsupported. Invalidate stale views on storage events, including clear.
- Reset preferences separately. On confirmed clear, cancel imports and pending saves, clear both in-memory workspaces and remove only DevRecall keys. Verify deletion and signal failures. Reload the demo from its bundled baseline. Downloaded files and clipboard copies remain under user control. Browser storage is local to the origin and profile and can be read by other users of that profile.
- Keep notes and edits out of request payloads, URLs, logging and analytics. No third-party AI, source files, diffs, telemetry or repository execution. Public subjects may contain sensitive text even after filtering. Preview the exact outgoing content before user-initiated sharing.
- Use UTF-8 Markdown with escaped user text and trusted links, plain text with explicit references, and CSV with a fixed header and one record per entry. Include scope, provenance, source, coverage and edited status. Emit coverage-only rows for projects without entries. Quote every field, double quotes inside values, preserve embedded newlines and use CRLF between CSV records. Prefix spreadsheet-sensitive text with an apostrophe when the first significant character is =, +, - or @, or the field begins with a tab or line break. Test leading whitespace, control characters and formula-like values in the target spreadsheet. Disclose the protective prefix in preview.
- Copy only on explicit action. If clipboard permission fails, provide selectable text. Build files locally. The future CLI may read an explicitly chosen local notes file. A scheduled job must exclude notes and publish only approved metadata to a review artifact with verified access.

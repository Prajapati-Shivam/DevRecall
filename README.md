# DevRecall

DevRecall combines selected public GitHub commits and personal work notes into a searchable timeline and editable work summaries. Draft entries keep their commit or note references so you can review them before sharing.

## Run locally

Use Node.js 20.9 or later and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The fictional demo opens by default. After the first page load, use the timeline, notes, reports and exports without network access. In Reports, select June 12, 2026 for a demo standup or any date in the June 8 demo week for a weekly summary.

The application requires no environment variables or GitHub credentials. To import public activity, switch workspaces, add an eligible public repository, save the exact branch, GitHub login, inclusive date range and IANA timezone, then choose **Import saved scope**.

## Reporting and privacy

- Reports can use a single day, a local calendar week or an explicit timesheet-description period. You can edit entries and export Markdown, plain text or CSV. Timesheet durations come from explicit note entries.
- Commit membership follows the pinned branch head. Attribution uses the linked author account ID. Day grouping uses the commit's committer timestamp in the selected timezone. Branch rewrites, delayed pushes and upstream date filtering can affect the returned evidence.
- Imports are bounded to 31 days and five pages of candidates per project. Anonymous GitHub rate limits are shared. Narrow the period when coverage is limited and check warnings before sharing.
- The browser stores notes, drafts and preferences locally. Imported timelines stay in memory. **Clear local data** restores the fictional demo and removes DevRecall's saved browser data. Review the outgoing text before copying or exporting it.

## Validate

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

The architecture and lifecycle evidence are available in [docs](docs/02-architecture.md) and the [evidence index](evidence/README.md).

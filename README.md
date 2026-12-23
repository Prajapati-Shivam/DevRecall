# DevRecall

Preparing a standup or weekly update often means reconstructing a week from several Git histories and personal notes. DevRecall groups selected public commits and local notes into a searchable timeline and editable, source-linked drafts.

[Open DevRecall](https://dev-recall-psi.vercel.app)

- Filter activity by project, category, date or text.
- Draft daily standups, weekly updates and timesheet descriptions. Inspect commit and note references and review your edits before sharing.
- Copy plain text or download Markdown, plain text or CSV.

[Demo timeline screenshot](evidence/screenshots/03-timeline.png) · [Weekly report screenshot](evidence/screenshots/03-weekly.png)

## Run locally

Use Node.js 24 and npm. No app environment variables are required.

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
- Git history does not measure hours or productivity. Reports describe selected linked commits and explicit notes, and preserve warnings when GitHub coverage is partial. Downloaded files and clipboard copies are managed outside DevRecall.

## Validate

```sh
npm run lint
npm test
npm run build
npm run typecheck
npx playwright install chromium
npm run test:e2e
```

## Architecture and deployment

Next.js serves the app and a bounded route for anonymous public GitHub metadata. The browser handles filtering, local persistence and deterministic report generation. [Architecture](docs/02-architecture.md) · [Vercel setup and release status](docs/07-deployment.md) · [Lifecycle evidence](evidence/README.md)

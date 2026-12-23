# DevRecall release checklist

## Package and local verification

- Archive the tracked release source. On Node.js 24 run `npm ci`, lint, Vitest, production build, type checking and Chrome end-to-end tests.
- Confirm the fictional demo works offline after initial load, with no token or environment file. Verify deterministic imports with synthetic fixtures.
- Scan Git history for accidentally tracked credentials. Review evidence for private repositories, secrets and personal work notes. Use fictional notes and quotes in public artifacts.
- Check the approved public repository, the exact branch or commit, and the scope of any pending license decision.

## Verification on Vercel

- Verify the project owner, production branch, source revision, Node.js version and build result.
- Verify the active POST rate limit on `/api/activity` and a regular import under that limit.
- Open the actual production URL in a clean, signed-out browser context. Open the demo, filter the timeline, add a fictional note, generate and edit a draft, download it and check the result. Clear demo data afterward.
- Import only the approved public DevRecall repository and record branch, date range, author selection, counts and coverage. Preserve any throttling or upstream limitation in evidence.
- Record the deployed URL and observed checks. See the [deployment guide](07-deployment.md) and [stage record](../evidence/07-deploy.md) for the release status.

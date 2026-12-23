# Stage 7 — Deploy

23 December 2026 · Prepare DevRecall for public release and verify the production build.

**GPT-6.2 Sol, Medium.** The session identified GPT-6.2 Sol, and the user confirmed Medium. Stage 6 used GPT-6.3 Astra, High. Sol and Medium follow the guide for release configuration and verification. Selector capture was unavailable.

## Decisions and changes

The user approved pushing to the existing public GitHub origin and deploying to Vercel. They deferred MIT licensing. The three Stage 6 release blockers passed regression checks in `8fb8b73`. Pagination and ambiguous project labels remain known limitations. Per-process import throttling still needs hosting-side verification.

Release preparation commit `972b28b` adds `vercel.json` with the Next.js preset and locked install, pins Node 24 in both package files, ignores local Vercel metadata, updates the README, and adds the [Vercel setup](../docs/07-deployment.md) and [release checklist](../docs/release-checklist.md). Anonymous public reads require no app credentials or environment template.

## Verification

Codex inspected Git history and source, checked the provider documentation, edited release configuration and guides, ran PowerShell and Playwright, reviewed evidence images and prepared the Git commits. The source archive came from Stage 6 commit `c4cb309`, with the Stage 7 package and Vercel settings copied in for verification. The initial `npm.cmd ci --no-audit --no-fund` exited 1 because the sandbox denied access to the shared npm cache. Retrying with the existing cache outside the sandbox exited 0 and installed 477 packages. npm reported an ESLint deprecation warning. The dependency pins were unchanged.

A filename-only scan of tracked text in reachable commits found no common credentials or private-key signatures. Git history contains no `.env` files. These are pattern-based checks. The screenshot review found fictional app activity and diagrams. Prior live logs record the approved repository and query metadata. A targeted log search found no common credential labels or personal email domains. [Validation output](logs/07-validation.log)

The local build passed lint, 64 Vitest tests, production compilation, type checking and 15 Chrome tests. The Chrome suite includes the offline filtering and export flow, simulated GitHub responses and the Stage 6 regressions. The [mobile screenshot](screenshots/07-clean-demo.png) came from the archived build. Next.js warned about the parent checkout's lockfile because the archive was nested inside it. The first live attempt started during final build processing and the server exited. The retry returned HTTP 200 and 13 matching commits on one page, with complete coverage and zero unlinked commits.

## External release status

[Public GitHub repository](https://github.com/Prajapati-Shivam/DevRecall) · `main` accepted release configuration `972b28b` and the local evidence checkpoint `97fabf6`. The user completed deployment manually in Vercel after the CLI reported that it was signed out.

GitHub's Vercel status check reported success for `97fabf6`. The [production URL](https://dev-recall-psi.vercel.app) returned HTTP 200 in a signed-out context. [Vercel deployment record](https://vercel.com/prajapatishivams-projects/dev-recall/12GCGRrqWt4qavjKEV58uReKeN8d)

The hosted smoke used Playwright with Chrome. It checked demo timeline filters, a fictional local note, draft generation and editing, and a TXT download that matched the preview. It then imported the approved public DevRecall repository for the repository owner on `main`, December 17–23 UTC. The endpoint returned 15 matching commits on one page with complete coverage and zero unlinked commits. The browser displayed and filtered the results, and the test cleared its local data.

Two early runs stopped at timeline assertions. The first search also matched a demo note, so the rerun used category and date filters as well. The second required clearing the search text retained after switching workspaces. The final run passed. The Vercel firewall rule and selected hosted runtime still need dashboard verification. [Hosted log](logs/07-hosted-smoke.log) · [Hosted demo screenshot](screenshots/07-hosted-demo.png)

Suggested checkpoint commit — `docs: record Stage 7 release verification and deployment status`.

## Original prompt

```text
Continue DevRecall. Read AGENTS.md, previous evidence and release-blocking review findings.

Act as a release engineer. Prepare DevRecall for a public GitHub repository and Vercel deployment.

1. Verify reproducible dependency installation, lint, typecheck, tests and production build from a clean checkout.
2. Verify deployment compatibility and server-side environment handling.
3. Ensure optional GitHub credentials are server-only and limited to necessary public read access; no private repositories.
4. Create a safe .env.example if configuration is required. Check .gitignore and scan for accidentally committed secrets.
5. Verify the demo works without credentials and offline/mock fixtures remain deterministic.
6. Update README.md with product problem, features, architecture, setup, demo, screenshots, testing, reporting accuracy and privacy limitations.
7. Propose an open-source license for my approval.
8. Create a release checklist and ensure screenshots/logs contain no real personal, employer or confidential data.
9. Prepare Vercel and repository configuration. Ask for approval before pushing to a public repository or deploying. Guide me through authentication if necessary; do not request secrets in chat.
10. After an approved deployment, smoke-test the real URL: open demo, import an approved public repository, filter timeline, add local note, generate/edit a report and export it. Record any unavailable steps.

Create:
- docs/07-deployment.md
- evidence/07-deploy.md
- release checklist

Record the actual public GitHub and deployment URLs, build status, production smoke test results and limitations. Do not invent links or claim successful deployment unless verified.
```

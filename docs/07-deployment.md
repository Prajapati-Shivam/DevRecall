# Stage 7 — Deployment

DevRecall is live at [dev-recall-psi.vercel.app](https://dev-recall-psi.vercel.app). Vercel reported a successful deployment for GitHub commit `97fabf6`. The signed-out production smoke passed, including the public import and report export. The hosting rate-limit rule still needs dashboard verification. [Verification details](../evidence/07-deploy.md)

DevRecall targets Vercel's Next.js preset and Node.js 24. The repository pins the Node major in `package.json` and uses `npm ci` and `npm run build` through `vercel.json`. The build produces a static shell and a dynamic Node.js import endpoint. The endpoint declares a 25-second function limit and its GitHub adapter budgets 20 seconds per project. [Vercel Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) · [Function duration](https://vercel.com/docs/functions/configuring-functions/duration)

## Hosting settings

- Import [Prajapati-Shivam/DevRecall](https://github.com/Prajapati-Shivam/DevRecall) into Vercel with the repository root as the root directory and `main` as the production branch. Use Vercel's generated production URL.
- Run with an empty application environment. The browser sends public import scope to its own origin. The server uses anonymous GitHub reads and forwards no tokens, cookies, or browser headers. Notes, edits and downloads remain browser-local. There is no deploy-time environment template.
- Set a Vercel WAF rate limit on POST requests to `/api/activity`. Start at five requests per minute per source IP to accommodate one full import. Verify the exact rule and normal import behavior on the target project. Per-process concurrency and cooldown in the app do not establish a shared quota across workers. Per-IP limits can still allow calls from multiple clients to exhaust the shared upstream quota. [Vercel WAF rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)
- Confirm the project URL opens for signed-out visitors and the server accepts a normal same-origin import. Keep local Vercel project metadata under the ignored `.vercel/` directory.

## Release and rollback

Record the source commit, Vercel build outcome, public URL and smoke results in the [stage evidence](../evidence/07-deploy.md). Follow the [release checklist](release-checklist.md). If a deployment fails smoke verification, use Vercel's rollback to a known-good deployment where available, or restore access protection while diagnosing the release. Browser data is scoped by origin, so preview and production use separate local storage. [Vercel rollback](https://vercel.com/docs/deployments/instant-rollback)

MIT is proposed. The owner deferred licensing, so the repository includes no license grant for DevRecall source. [MIT license summary](https://choosealicense.com/licenses/mit/)

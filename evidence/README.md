# DevRecall lifecycle evidence

Each lifecycle stage gets its own record. The record includes the original prompt, actual model and reasoning effort with their provenance, decisions, files changed, commands and observed outcomes, limitations, artifact links and a proposed commit message. Record commit IDs after they exist in a later evidence update or the final summary.

| Stage | Record |
| --- | --- |
| 1. Understand | [Stage evidence](01-understand.md) · [Requirements](../docs/01-understand.md) · `751e50f` |
| 2. Plan | [Stage evidence](02-plan.md) · [Architecture](../docs/02-architecture.md) · [Implementation plan](../docs/implementation-plan.md) · `835edce` |
| 3. Build | [Stage evidence](03-build.md) · [Local setup](../README.md) · `7e61038` |
| 4. Test | [Stage evidence](04-test.md) · [Acceptance matrix](../docs/04-test-plan.md) · [Defects](../docs/defects.md) · `62c493f` |
| 5. Debug | [Stage evidence](05-debug.md) · [Debugging report](../docs/05-debugging-report.md) · `60335f7`, `8299a2e`, `ad4d189`, `c6ea262` |
| 6. Review | [Stage evidence](06-review.md) · [Release review](../docs/06-code-review.md) · `0d50381`, `0c7b69d`, `8fb8b73` |
| 7. Deploy | [Stage evidence](07-deploy.md) · [Deployment guide](../docs/07-deployment.md) · `972b28b` |

## Collecting artifacts

Capture the prompt and selected model and effort before work begins when the selector is visible. Capture the resulting Codex summary and meaningful stage output. Review captures before saving them under `evidence/screenshots/` with a stage prefix. Use `evidence/logs/` for sanitized execution logs. Add relative links to artifacts that exist and describe unavailable captures in the stage record.

Use fictional activity and remove credentials, Git author emails, private repository names, employer work and confidential notes from shared evidence. Record whether each check passed, failed, was skipped or was not run. Keep proposals and planned tests distinct from observed results.

Review repository status and the staged diff before committing the current stage's files. Commit before moving to the next stage.

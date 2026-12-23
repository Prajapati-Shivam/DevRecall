import { z } from "zod"
import { branch, categorize, id, owner, repo, sha, subjectOf, windowFor, type ImportRequest, type ImportResult } from "./activity"

export class ImportError extends Error {
  constructor(readonly status: number, readonly code: string, readonly retryAfterSeconds?: number) { super(code) }
}
const repository = z.object({ id, owner: z.object({ login: owner }), name: repo, private: z.literal(false), visibility: z.literal("public") })
const account = z.object({ id, login: owner })
const ref = z.object({ ref: z.string(), object: z.object({ type: z.literal("commit"), sha }) })
const candidate = z.object({
  sha, author: z.object({ id }).nullable(),
  commit: z.object({ committer: z.object({ date: z.iso.datetime() }), message: z.string() }),
})

function delay(headers: Headers) {
  const stated = headers.get("retry-after")
  if (stated && /^\d{1,8}$/.test(stated)) return Math.max(1, Number(stated))
  const reset = Number(headers.get("x-ratelimit-reset"))
  return reset && headers.get("x-ratelimit-remaining") === "0" ? Math.max(1, reset - Math.floor(Date.now() / 1000)) : 60
}

async function jsonBody(response: Response) {
  const reader = response.body?.getReader()
  if (!reader) throw new ImportError(502, "upstream_failure")
  const decoder = new TextDecoder()
  let bytes = 0
  let json = ""
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > 2 * 1024 * 1024) throw new ImportError(502, "body_limit")
      json += decoder.decode(value, { stream: true })
    }
    return JSON.parse(json + decoder.decode()) as unknown
  } finally {
    void reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

async function isRateLimited(response: Response) {
  if (response.status === 429) return true
  if (response.status !== 403) return false
  if (response.headers.has("retry-after") || response.headers.get("x-ratelimit-remaining") === "0") return true
  if (!response.body) return false

  // GitHub can signal a secondary limit in the message alone.
  try {
    const body = z.object({ message: z.string() }).safeParse(await jsonBody(response))
    return body.success && /\bsecondary rate limit\b/i.test(body.data.message)
  } catch (error) {
    if (error instanceof SyntaxError) return false
    throw error
  }
}

export async function importActivity(input: ImportRequest, signal: AbortSignal, fetcher = fetch): Promise<ImportResult> {
  const { start, end, timeZone } = input
  let bounds: ReturnType<typeof windowFor>
  try {
    bounds = windowFor(start, end, timeZone)
    if (bounds.since < "1970" || bounds.until >= "2100") throw new RangeError()
  } catch { throw new ImportError(400, "invalid_date_range") }
  const budget = AbortSignal.any([signal, AbortSignal.timeout(20_000)])
  let retryAfterSeconds: number | undefined
  async function get(path: string, missing: string) {
    if (retryAfterSeconds) throw new ImportError(429, "rate_limit", retryAfterSeconds)
    const timeout = AbortSignal.any([budget, AbortSignal.timeout(5_000)])
    try {
      const response = await fetcher(new URL(path, "https://api.github.com"), {
        cache: "no-store", redirect: "manual", signal: timeout,
        headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2026-03-10", "User-Agent": "DevRecall" },
      })
      if (await isRateLimited(response)) throw new ImportError(429, "rate_limit", delay(response.headers))
      if (response.status >= 300 && response.status < 400) throw new ImportError(409, "selection_changed")
      if (response.status === 404 || response.status === 403) throw new ImportError(404, missing)
      if (response.status === 409) {
        const body = z.object({ message: z.string() }).safeParse(await jsonBody(response))
        throw new ImportError(409, body.success && /^git repository is empty\.?$/i.test(body.data.message) ? "empty_repository" : "branch_conflict")
      }
      if (!response.ok) throw new ImportError(502, "upstream_failure")
      if (response.headers.get("x-ratelimit-remaining") === "0") retryAfterSeconds = delay(response.headers)
      return { body: await jsonBody(response), link: response.headers.get("link") }
    } catch (error) {
      if (error instanceof ImportError) throw error
      if (timeout.aborted) throw new ImportError(504, "timeout")
      throw new ImportError(502, "upstream_failure")
    }
  }

  const base = `/repos/${encodeURIComponent(input.owner)}/${encodeURIComponent(input.repo)}`
  const selected = repository.safeParse((await get(base, "repository_unavailable")).body)
  if (!selected.success) throw new ImportError(404, "repository_unavailable")
  const repoId = selected.data.id
  const actualOwner = selected.data.owner.login
  const actualRepo = selected.data.name
  const same = (left: string, right: string) => left.toLowerCase() === right.toLowerCase()
  if (!same(actualOwner, input.owner) || !same(actualRepo, input.repo) ||
    (input.expectedRepoId && repoId !== input.expectedRepoId)) throw new ImportError(409, "selection_changed")

  const user = account.safeParse((await get(`/users/${encodeURIComponent(input.author)}`, "author_unavailable")).body)
  if (!user.success || !same(user.data.login, input.author) ||
    (input.expectedAuthorId && user.data.id !== input.expectedAuthorId)) throw new ImportError(409, "selection_changed")
  const scope: ImportResult["scope"] = {
    owner: actualOwner, repo: actualRepo, repoId, author: user.data.login, authorId: user.data.id,
    branch: input.branch, head: null, start, end, timeZone,
  }
  const coverage: ImportResult["coverage"] = { state: "complete", reasons: [], pages: 0, matched: 0, unmatched: 0, invalid: 0 }
  try {
    const name = branch.parse(input.branch).split("/").map(encodeURIComponent).join("/")
    const selectedRef = ref.safeParse((await get(`${base}/git/ref/heads/${name}`, "branch_unavailable")).body)
    if (!selectedRef.success || selectedRef.data.ref !== `refs/heads/${input.branch}`) throw new ImportError(502, "upstream_failure")
    scope.head = selectedRef.data.object.sha
  } catch (error) {
    if (!(error instanceof ImportError) || error.code !== "empty_repository") throw error
    coverage.reasons.push("empty_repository")
    return { scope, coverage, activity: [] }
  }

  const seen = new Map<string, z.infer<typeof candidate> | null>()
  const reasons = new Set<string>()
  for (let page = 1; page <= 5; page++) {
    try {
      const params = new URLSearchParams({ sha: scope.head, since: bounds.since, until: bounds.until, per_page: "100", page: String(page) })
      const { body, link } = await get(`${base}/commits?${params}`, "branch_unavailable")
      if (!Array.isArray(body) || body.length > 100) throw new ImportError(502, "upstream_failure")
      coverage.pages++
      let newRecords = 0
      for (const raw of body) {
        const row = candidate.safeParse(raw)
        if (!row.success) { coverage.invalid++; reasons.add("invalid_record"); continue }
        const entry = row.data
        if (!seen.has(entry.sha)) { seen.set(entry.sha, entry); newRecords++; continue }
        const prior = seen.get(entry.sha)
        if (prior && (prior.author?.id !== entry.author?.id || prior.commit.message !== entry.commit.message ||
            prior.commit.committer.date !== entry.commit.committer.date)) {
          seen.set(entry.sha, null); coverage.invalid++; reasons.add("invalid_record")
        }
      }
      const next = link ? /<[^<>]+>\s*;\s*rel="next"/i.test(link) : false
      if (link && (!/<[^<>]+>\s*;\s*rel="[^"]+"/i.test(link) || (/rel\s*=\s*"?next/i.test(link) && !next))) {
        reasons.add("pagination"); break
      }
      if (!next) break
      if (newRecords === 0) { reasons.add("pagination"); break }
      if (page === 5) reasons.add("page_limit")
    } catch (error) {
      if (coverage.pages === 0 || !(error instanceof ImportError)) throw error
      reasons.add(error.code)
      retryAfterSeconds = error.retryAfterSeconds ?? retryAfterSeconds
      break
    }
  }
  const activity: ImportResult["activity"] = []
  for (const entry of seen.values()) {
    if (!entry) continue
    const committedAt = entry.commit.committer.date
    const instant = Date.parse(committedAt)
    if (instant < bounds.lower || instant >= bounds.upper) continue
    if (!entry.author) { coverage.unmatched++; reasons.add("unmatched_author"); continue }
    if (entry.author.id !== scope.authorId) continue
    const subject = subjectOf(entry.commit.message)
    activity.push({ sha: entry.sha, committedAt, subject: subject.subject, flags: subject.flags as ("redacted" | "truncated")[],
      category: categorize(subject.subject) })
  }
  coverage.matched = activity.length
  coverage.reasons = [...reasons]
  coverage.state = reasons.size ? "partial" : "complete"
  coverage.retryAfterSeconds = retryAfterSeconds
  return { scope, activity, coverage }
}

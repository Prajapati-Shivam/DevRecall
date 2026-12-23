import { afterEach, describe, expect, it, vi } from "vitest"
import { POST } from "../src/app/api/activity/route"
import { importActivity } from "../src/lib/github"
import { authorId, fixtureSha, head, mockGitHub, mockedNextPage, publicLookup, rawCommit, repositoryMetadata, selected } from "./fixtures/synthetic"

function run(responses: Response[], changes = {}) {
  const mock = mockGitHub(responses)
  const result = importActivity({ ...selected, ...changes }, new AbortController().signal, mock.fetcher)
  return { ...mock, result }
}

describe("GitHub adapter", () => {
  it("pins the exact branch, filters by linked account and local date, and strips metadata", async () => {
    const rows = [
      rawCommit(1, { instant: "2026-03-08T05:00:00Z", message: "feat: update author@example.test\nBody stays upstream" }),
      rawCommit(2, { instant: "2026-03-09T03:59:59Z" }),
      rawCommit(3, { instant: "2026-03-09T04:00:00Z" }),
      rawCommit(4, { instant: "2026-03-08T04:59:59Z" }),
      rawCommit(5, { id: 18 }),
      rawCommit(6, { id: null }),
    ]
    const { calls, result } = run([...publicLookup(), Response.json(rows)])
    const imported = await result
    expect(imported.scope).toMatchObject({ branch: selected.branch, head, authorId })
    expect(imported.activity.map(row => row.sha)).toEqual([fixtureSha(1), fixtureSha(2)])
    expect(imported.activity[0]).toMatchObject({ category: "feature", subject: "feat: update [email removed]", flags: ["redacted"] })
    expect(imported.coverage).toMatchObject({ state: "partial", reasons: ["unmatched_author"], unmatched: 1, matched: 2 })
    expect(JSON.stringify(imported)).not.toMatch(/@example\.test|Body stays upstream|Fictional Writer/)
    expect(calls.map(call => call.url.pathname)).toEqual([
      "/repos/fictional-lab/lantern", "/users/demo-writer",
      "/repos/fictional-lab/lantern/git/ref/heads/feature/export", "/repos/fictional-lab/lantern/commits",
    ])
    expect(calls.every(call => call.url.origin === "https://api.github.com" && call.options?.redirect === "manual")).toBe(true)
    expect(calls[3].url.searchParams.get("sha")).toBe(head)
    expect(calls[3].url.searchParams.get("since")).toBe("2026-03-08T04:59:59Z")
    expect(calls[3].url.searchParams.get("until")).toBe("2026-03-09T04:00:00Z")
  })

  it.each([
    ["private", () => Response.json({ ...repositoryMetadata(), private: true, visibility: "private" })],
    ["missing", () => Response.json({}, { status: 404 })],
  ])("stops at the %s repository lookup", async (_name, response) => {
    const { calls, result } = run([response()])
    await expect(result).rejects.toMatchObject({ status: 404, code: "repository_unavailable" })
    expect(calls).toHaveLength(1)
  })

  it("declines a redirect before reading Git activity", async () => {
    const { calls, result } = run([new Response(null, { status: 301, headers: { Location: "https://redirect.example.invalid/" } })])
    await expect(result).rejects.toMatchObject({ status: 409, code: "selection_changed" })
    expect(calls).toHaveLength(1)
  })

  it.each([
    ["repository", { expectedRepoId: 42 }, 1],
    ["author", { expectedAuthorId: 44 }, 2],
  ])("stops when a saved %s ID changes", async (_name, changes, expectedCalls) => {
    const { calls, result } = run(publicLookup(), changes)
    await expect(result).rejects.toMatchObject({ status: 409, code: "selection_changed" })
    expect(calls).toHaveLength(expectedCalls)
  })

  it("rejects a different branch ref", async () => {
    const setup = publicLookup()
    setup[2] = Response.json({ ref: "refs/heads/main", object: { type: "commit", sha: head } })
    const { calls, result } = run(setup)
    await expect(result).rejects.toMatchObject({ status: 502, code: "upstream_failure" })
    expect(calls).toHaveLength(3)
  })

  it("distinguishes an explicitly empty repository from a missing branch", async () => {
    const empty = publicLookup()
    empty[2] = Response.json({ message: "Git Repository is empty." }, { status: 409 })
    await expect(run(empty).result).resolves.toMatchObject({
      scope: { head: null }, coverage: { state: "complete", reasons: ["empty_repository"], pages: 0 }, activity: [],
    })
    const missing = publicLookup()
    missing[2] = new Response(null, { status: 404 })
    await expect(run(missing).result).rejects.toMatchObject({ status: 404, code: "branch_unavailable" })
  })

  it("marks a completed empty result distinctly from unlinked activity", async () => {
    await expect(run([...publicLookup(), Response.json([])]).result).resolves.toMatchObject({
      activity: [], coverage: { state: "complete", reasons: [], matched: 0 },
    })
    await expect(run([...publicLookup(), Response.json([rawCommit(1, { id: null })])]).result).resolves.toMatchObject({
      activity: [], coverage: { state: "partial", reasons: ["unmatched_author"], unmatched: 1 },
    })
  })

  it("deduplicates across pages and constructs the next request from the pinned scope", async () => {
    const shared = rawCommit(1)
    const { calls, result } = run([
      ...publicLookup(), Response.json([shared], { headers: { Link: mockedNextPage } }),
      Response.json([shared, rawCommit(2)]),
    ])
    await expect(result).resolves.toMatchObject({ activity: [{ sha: fixtureSha(1) }, { sha: fixtureSha(2) }],
      coverage: { state: "complete", pages: 2, matched: 2 } })
    expect(calls[4].url.origin).toBe("https://api.github.com")
    expect(calls[4].url.pathname).toBe(calls[3].url.pathname)
    expect(calls[4].url.searchParams.get("page")).toBe("2")
    expect(calls[4].url.searchParams.get("sha")).toBe(head)
  })

  it("excludes conflicting copies, flags invalid entries and retains independent commits", async () => {
    const { result } = run([
      ...publicLookup(), Response.json([rawCommit(1), rawCommit(2)], { headers: { Link: mockedNextPage } }),
      Response.json([rawCommit(1, { id: 18 }), { sha: "invalid" }, rawCommit(3)]),
    ])
    await expect(result).resolves.toMatchObject({ activity: [{ sha: fixtureSha(2) }, { sha: fixtureSha(3) }],
      coverage: { state: "partial", reasons: ["invalid_record"], invalid: 2 } })
  })

  it("stops after five pages even when another page is advertised", async () => {
    const pages = Array.from({ length: 5 }, (_, page) =>
      Response.json(Array.from({ length: 100 }, (_, index) => rawCommit(page * 100 + index + 1)), { headers: { Link: mockedNextPage } }))
    const { calls, result } = run([...publicLookup(), ...pages])
    await expect(result).resolves.toMatchObject({ coverage: { state: "partial", reasons: ["page_limit"], pages: 5, matched: 500 } })
    expect(calls).toHaveLength(8)
  })

  it("flags a repeated page that still advertises more results", async () => {
    const pages = Array.from({ length: 2 }, () => Response.json([rawCommit(1)], { headers: { Link: mockedNextPage } }))
    const { calls, result } = run([...publicLookup(), ...pages])
    await expect(result).resolves.toMatchObject({ coverage: { state: "partial", reasons: ["pagination"], pages: 2, matched: 1 } })
    expect(calls).toHaveLength(5)
  })

  it("preserves earlier records when pagination metadata is malformed", async () => {
    const { calls, result } = run([...publicLookup(), Response.json([rawCommit(1)], { headers: { Link: "not a link" } })])
    await expect(result).resolves.toMatchObject({ coverage: { state: "partial", reasons: ["pagination"], matched: 1 } })
    expect(calls).toHaveLength(4)
  })

  it("distinguishes throttling before and after a successful page", async () => {
    const limited = () => new Response(null, { status: 429, headers: { "Retry-After": "90" } })
    await expect(run([...publicLookup(), limited()]).result).rejects.toMatchObject({ status: 429, retryAfterSeconds: 90 })
    const { result } = run([...publicLookup(), Response.json([rawCommit(1)], { headers: { Link: mockedNextPage } }), limited()])
    await expect(result).resolves.toMatchObject({ coverage: { state: "partial", reasons: ["rate_limit"], retryAfterSeconds: 90, matched: 1 } })
  })

  it("aligns headerless secondary rate limiting with the retry guidance", async () => {
    const secondaryLimit = Response.json({ message: "You have exceeded a secondary rate limit." }, { status: 403 })
    const { calls, result } = run([...publicLookup(), secondaryLimit])
    await expect(result).rejects.toMatchObject({ status: 429, code: "rate_limit", retryAfterSeconds: 60 })
    expect(calls).toHaveLength(4)
  })

  it("keeps earlier pages and pauses on a secondary limit with primary quota remaining", async () => {
    const limited = Response.json({ message: "You have exceeded a secondary rate limit. Please wait." },
      { status: 403, headers: { "x-ratelimit-remaining": "10" } })
    const { result } = run([...publicLookup(), Response.json([rawCommit(1)], { headers: { Link: mockedNextPage } }), limited])
    await expect(result).resolves.toMatchObject({
      activity: [{ sha: fixtureSha(1) }],
      coverage: { state: "partial", reasons: ["rate_limit"], retryAfterSeconds: 60, matched: 1 },
    })
  })

  it.each(["", "Forbidden", JSON.stringify({ message: "Resource not accessible" })])(
    "keeps unrelated 403 responses unavailable (%j)", async body => {
      const { result } = run([new Response(body, { status: 403 })])
      await expect(result).rejects.toMatchObject({ status: 404, code: "repository_unavailable" })
    },
  )

  it("rejects a malformed first page and limits decoded response size", async () => {
    await expect(run([...publicLookup(), Response.json({ records: [] })]).result).rejects.toMatchObject({ status: 502 })
    await expect(run([...publicLookup(), new Response("a".repeat(2 * 1024 * 1024 + 1))]).result)
      .rejects.toMatchObject({ status: 502, code: "body_limit" })
  })

  it("uses a bounded cancellation signal and maps interrupted upstream work", async () => {
    const controller = new AbortController()
    const fetcher: typeof fetch = async (_url, options) => {
      expect(options?.signal?.aborted).toBe(false)
      controller.abort()
      expect(options?.signal?.aborted).toBe(true)
      throw new DOMException("Fixture canceled", "AbortError")
    }
    await expect(importActivity(selected, controller.signal, fetcher)).rejects.toMatchObject({ status: 504, code: "timeout" })
  })

  it("sets both request and project time budgets", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout")
    try {
      const { result } = run([...publicLookup(), Response.json([])])
      await result
      expect(timeout.mock.calls.map(([milliseconds]) => milliseconds)).toEqual([20_000, 5_000, 5_000, 5_000, 5_000])
    } finally { timeout.mockRestore() }
  })

  it("rejects an oversized time range before contacting GitHub", async () => {
    const { calls, result } = run([], { end: "2026-04-08" })
    await expect(result).rejects.toMatchObject({ status: 400, code: "invalid_date_range" })
    expect(calls).toHaveLength(0)
  })
})

describe("Activity route", () => {
  afterEach(() => vi.unstubAllGlobals())

  const url = "http://localhost/api/activity"

  function post(body: string, headers: Record<string, string> = { "Content-Type": "application/json" }) {
    return POST(new Request(url, { method: "POST", body, headers }))
  }

  it.each([
    ["arbitrary owner URL", { ...selected, owner: "https://fixture.example.invalid/" }],
    ["invalid repository", { ...selected, repo: ".." }],
    ["author email", { ...selected, author: "author@example.test" }],
    ["missing eligibility", { ...selected, publicPersonalProject: false }],
    ["extra note field", { ...selected, note: "Private fixture marker" }],
  ])("rejects %s before issuing upstream requests", async (_name, value) => {
    const fetcher = vi.fn()
    vi.stubGlobal("fetch", fetcher)
    const response = await post(JSON.stringify(value))
    expect(response.status).toBe(400)
    expect(fetcher).not.toHaveBeenCalled()
  })

  it("rejects the wrong media type, cross-origin requests, and oversized bodies", async () => {
    const fetcher = vi.fn()
    vi.stubGlobal("fetch", fetcher)
    const body = JSON.stringify(selected)
    expect((await post(body, { "Content-Type": "text/plain" })).status).toBe(415)
    expect((await post(body, { "Content-Type": "application/json", Origin: "https://fixture.example.invalid" })).status).toBe(403)
    expect((await post(" ".repeat(4097))).status).toBe(413)
    expect(fetcher).not.toHaveBeenCalled()
  })

  it("returns only projected metadata and prevents caching", async () => {
    const mock = mockGitHub([...publicLookup(), Response.json([rawCommit(1, { message: "fix: contact author@example.test" })])])
    vi.stubGlobal("fetch", mock.fetcher)
    const response = await post(JSON.stringify(selected))
    expect(response.status).toBe(200)
    expect(response.headers.get("cache-control")).toBe("no-store")
    const payload = await response.json()
    expect(payload.activity[0]).toEqual({
      sha: fixtureSha(1), committedAt: "2026-03-08T07:00:00Z", subject: "fix: contact [email removed]",
      category: "fix", flags: ["redacted"],
    })
    expect(JSON.stringify(payload)).not.toContain("example.test")
  })
})

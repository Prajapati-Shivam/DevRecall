import { describe, expect, it } from "vitest"
import { importActivity } from "../src/lib/github"
import { demoProjects, demoRows } from "../src/lib/demo"
import { buildDraft, serialize } from "../src/lib/report"
import { emptyCoverage, windowFor } from "../src/lib/activity"

describe("Build smoke", () => {
  it("keeps calendar boundaries and traceable output", () => {
    const range = windowFor("2026-03-08", "2026-03-08", "America/New_York")
    expect(range.upper - range.lower).toBe(23 * 60 * 60 * 1000)
    const draft = buildDraft("Weekly progress", {
      author: "demo-writer", timeZone: "UTC", weekStart: "Monday", start: "2026-06-08", end: "2026-06-14",
      projects: demoProjects.map(project => ({ key: project.key, name: project.repo, branch: project.branch, coverage: emptyCoverage("complete") })),
    }, demoRows, true)
    expect(draft.entries).toHaveLength(10)
    expect(serialize(draft, "md")).toContain("Demo fixture demo")
    draft.entries[0].edited = '=Example("quoted, field")'
    expect(serialize(draft, "csv")).toContain(`"'=Example(""quoted, field"")"`)
  })

  it("retains validated candidates when a later page fails", async () => {
    const head = "a".repeat(40)
    const sha = "b".repeat(40)
    const pages = [
      Response.json({ id: 41, owner: { login: "fictional-lab" }, name: "lantern", private: false, visibility: "public" }),
      Response.json({ id: 17, login: "demo-writer" }),
      Response.json({ ref: "refs/heads/main", object: { type: "commit", sha: head } }),
      Response.json([{ sha, author: { id: 17 }, commit: {
        committer: { date: "2026-06-10T15:00:00Z", email: "synthetic@example.test" },
        message: "fix: update export\nSynthetic body",
      } }], { headers: { Link: '<https://api.github.com/unused>; rel="next"' } }),
      Response.json({}, { status: 503 }),
    ]
    const urls: URL[] = []
    const fetcher = (async (url: URL) => { urls.push(url); return pages.shift()! }) as typeof fetch
    const result = await importActivity({ owner: "fictional-lab", repo: "lantern", branch: "main", author: "demo-writer",
      start: "2026-06-08", end: "2026-06-14", timeZone: "UTC", publicPersonalProject: true }, new AbortController().signal, fetcher)
    expect(result.coverage.state).toBe("partial")
    expect(result.activity.map(row => row.subject)).toEqual(["fix: update export"])
    expect(JSON.stringify(result)).not.toContain("example.test")
    expect(urls[4].pathname).toBe("/repos/fictional-lab/lantern/commits")
    expect(urls[4].searchParams.get("sha")).toBe(head)
  })
})

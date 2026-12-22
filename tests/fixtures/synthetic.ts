import { emptyCoverage, type ImportRequest, type ImportResult } from "../../src/lib/activity"

export const selected: ImportRequest = {
  owner: "fictional-lab",
  repo: "lantern",
  branch: "feature/export",
  author: "demo-writer",
  start: "2026-03-08",
  end: "2026-03-08",
  timeZone: "America/New_York",
  publicPersonalProject: true,
}

export function fixtureSha(index: number) {
  return index.toString(16).padStart(40, "0")
}

export const head = fixtureSha(999)
export const authorId = 17
export const repoId = 41
export const fixtureDate = "2026-03-08T07:00:00Z"
export const fixtureSubject = "fix(export): keep <draft> text literal"
export const mockedNextPage = '<https://pagination.example.invalid/next>; rel="next"'

export function repositoryMetadata(name = selected.repo, id = repoId) {
  return { id, owner: { login: selected.owner }, name, private: false, visibility: "public" }
}

export function publicLookup(name = selected.repo, id = repoId) {
  return [
    Response.json(repositoryMetadata(name, id)),
    Response.json({ id: authorId, login: selected.author }),
    Response.json({ ref: `refs/heads/${selected.branch}`, object: { type: "commit", sha: head } }),
  ]
}

export function rawCommit(
  index: number,
  { id = authorId, instant = fixtureDate, message = fixtureSubject }:
    { id?: number | null; instant?: string; message?: string } = {},
) {
  return {
    sha: fixtureSha(index),
    author: id === null ? null : { id, login: selected.author },
    commit: {
      author: { name: "Fictional Writer", email: "author@example.test", date: "2025-12-30T00:00:00Z" },
      committer: { date: instant, email: "committer@example.test" },
      message,
    },
  }
}

export function mockGitHub(responses: Response[]) {
  const calls: { url: URL; options?: RequestInit }[] = []
  const fetcher: typeof fetch = async (input, options) => {
    calls.push({ url: new URL(String(input)), options })
    const response = responses.shift()
    if (!response) throw new Error("Unexpected test request")
    return response
  }
  return { calls, fetcher }
}

export function browserImport(repo = selected.repo, id = repoId): ImportResult {
  return {
    scope: {
      owner: selected.owner, repo, repoId: id, branch: selected.branch, head, author: selected.author,
      authorId, start: selected.start, end: selected.end, timeZone: selected.timeZone,
    },
    activity: [{ sha: fixtureSha(1), committedAt: fixtureDate, subject: fixtureSubject, flags: [], category: "fix" }],
    coverage: { ...emptyCoverage("partial", "page_limit"), pages: 5, matched: 1 },
  }
}

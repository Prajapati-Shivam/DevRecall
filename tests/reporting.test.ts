import { describe, expect, it } from "vitest"
import { categorize, emptyCoverage, formats, localDay, noteSchema, notesToRows, reference, sourceSchema, subjectOf, weekOf, windowFor, type Row } from "../src/lib/activity"
import { buildDraft, serialize, type ReportScope } from "../src/lib/report"
import { fixtureSha } from "./fixtures/synthetic"

const north = "fictional-lab/north"
const south = "fictional-lab/south"
const scope: ReportScope = {
  start: "2026-03-08", end: "2026-03-14", author: "demo-writer", timeZone: "America/New_York", weekStart: "Sunday",
  projects: [
    { key: north, name: "North", branch: "main", coverage: emptyCoverage("complete") },
    { key: south, name: "South", branch: "release", coverage: emptyCoverage("partial", "page_limit") },
  ],
}

function commit(project: string, repo: string, day: string): Row {
  const sha = fixtureSha(1)
  return { id: `${project}:${sha}`, project, day, category: "fix", text: "fix: adjust the draft label",
    source: { type: "git", owner: "fictional-lab", repo, sha } }
}

const northCommit = commit(north, "North", "2026-03-09")
const southCommit = commit(south, "South", "2026-03-08")
const [testing, blocker, nextStep] = notesToRows([
  { id: "73c2cd04-e422-4715-9f47-6024885e44a1", revision: 1, project: north, day: "2026-03-08",
    kind: "testing", text: 'Checked "preview", then export.\nRecorded the second step.', minutes: 25 },
  { id: "73c2cd04-e422-4715-9f47-6024885e44a2", revision: 3, project: north, day: "2026-03-08",
    kind: "blocker", text: "Awaiting the fictional review." },
  { id: "73c2cd04-e422-4715-9f47-6024885e44a3", revision: 1, project: north, day: "2026-03-08",
    kind: "next step", text: "Review the prepared draft." },
])

// The exporter quotes every field. The fixture reader checks record boundaries too.
function readQuotedCsv(csv: string) {
  const rows: string[][] = []
  let row: string[] = []
  let length = 0
  for (const match of csv.matchAll(/"((?:[^"]|"")*)"(,|\r\n)/g)) {
    expect(match.index).toBe(length)
    length += match[0].length
    row.push(match[1].replaceAll('""', '"'))
    if (match[2] === "\r\n") { rows.push(row); row = [] }
  }
  expect(length).toBe(csv.length)
  expect(row).toEqual([])
  return rows
}

describe("Calendar, categorization and source validation", () => {
  it("uses both DST interval lengths and the two occurrences of a repeated hour", () => {
    const spring = windowFor("2026-03-08", "2026-03-08", scope.timeZone)
    const fall = windowFor("2026-11-01", "2026-11-01", scope.timeZone)
    expect(spring.upper - spring.lower).toBe(23 * 3_600_000)
    expect(fall.upper - fall.lower).toBe(25 * 3_600_000)
    expect(localDay("2026-11-01T05:30:00Z", scope.timeZone)).toBe("2026-11-01")
    expect(localDay("2026-11-01T06:30:00Z", scope.timeZone)).toBe("2026-11-01")
    expect(localDay("2026-11-02T04:59:59Z", scope.timeZone)).toBe("2026-11-01")
    expect(localDay("2026-11-02T05:00:00Z", scope.timeZone)).toBe("2026-11-02")
  })

  it("uses Monday and Sunday week preferences across year boundaries", () => {
    expect(weekOf("2026-01-01", "Monday")).toEqual(["2025-12-29", "2026-01-04"])
    expect(weekOf("2026-01-01", "Sunday")).toEqual(["2025-12-28", "2026-01-03"])
  })

  it("accepts exactly 31 dates and rejects reversed or nonexistent dates", () => {
    expect(windowFor("2026-01-01", "2026-01-31", "UTC").until).toBe("2026-02-01T00:00:00Z")
    expect(() => windowFor("2026-01-01", "2026-02-01", "UTC")).toThrow()
    expect(() => windowFor("2026-01-03", "2026-01-01", "UTC")).toThrow()
    expect(() => windowFor("2011-12-29", "2011-12-31", "Pacific/Apia")).toThrow()
  })

  it.each([
    ["feat(ui)!: add a shortcut", "feature"], ["FIX: correct a label", "fix"],
    ["refactor(calendar): reuse the period helper", "refactor"], ["docs: revise instructions", "docs"],
    ["Merge branch", "other"], ["feat: ", "other"], ["", "other"], ["Δοκιμή 🧪", "other"],
  ])("classifies %j as %s", (message, expected) => {
    expect(categorize(message)).toBe(expected)
  })

  it("keeps a Unicode subject, discards the body and truncates by code point", () => {
    expect(subjectOf(" docs: 更新 🧪\r\nSecond line")).toEqual({ subject: "docs: 更新 🧪", flags: [] })
    expect(subjectOf("\nBody only")).toEqual({ subject: "", flags: [] })
    expect(subjectOf("🧪".repeat(241))).toEqual({ subject: "🧪".repeat(240), flags: ["truncated"] })
  })

  it("validates persisted source coordinates and note duration bounds", () => {
    expect(reference(sourceSchema.parse(northCommit.source))).toBe(`https://github.com/fictional-lab/North/commit/${fixtureSha(1)}`)
    expect(sourceSchema.safeParse({ ...northCommit.source, owner: "https://fixture.example.invalid/" }).success).toBe(false)
    const note = { id: testing.id, revision: 1, project: north, day: testing.day, kind: "testing", text: "Example" }
    for (const minutes of [undefined, 1, 1440]) expect(noteSchema.safeParse({ ...note, minutes }).success).toBe(true)
    for (const minutes of [0, 1.5, 1441]) expect(noteSchema.safeParse({ ...note, minutes }).success).toBe(false)
  })
})

describe("Draft generation and exports", () => {
  it.each(formats)("builds a deterministic %s with only in-scope records", format => {
    const dailyScope = format === "Daily standup" ? { ...scope, end: scope.start } : scope
    const eligible = format === "Daily standup" ? [southCommit, testing, blocker, nextStep] : [northCommit, southCommit, testing, blocker, nextStep]
    const rows = [northCommit, southCommit, testing, blocker, nextStep, commit("outside", "Outside", scope.start),
      { ...northCommit, id: "outside-date", day: "2026-03-15" }]
    const draft = buildDraft(format, dailyScope, rows, false)
    expect(new Set(draft.entries.map(entry => entry.id))).toEqual(new Set(eligible.map(entry => entry.id)))
    expect(draft.entries.every(entry => eligible.some(row => row.id === entry.id &&
      row.text === entry.text && reference(row.source) === reference(entry.source)))).toBe(true)
    for (const kind of ["md", "txt", "csv"] as const) {
      expect(serialize(draft, kind)).toBe(serialize(buildDraft(format, dailyScope, [...rows].reverse(), false), kind))
    }
  })

  it("keeps the same commit SHA under two different project sources and orders a timesheet by day", () => {
    const draft = buildDraft("Timesheet description", scope, [northCommit, southCommit], false)
    expect(draft.entries.map(entry => entry.project)).toEqual([south, north])
    const report = serialize(draft, "txt")
    expect(report).toContain(reference(northCommit.source))
    expect(report).toContain(reference(southCommit.source))
    expect(report).not.toMatch(/min \(user-entered\)|Blockers|Next steps|Completed work|Productivity/)
  })

  it("includes explicit blocker, next step and duration statements with their own sources", () => {
    const draft = buildDraft("Daily standup", { ...scope, end: scope.start }, [nextStep, blocker, testing], false)
    const text = serialize(draft, "txt")
    expect(draft.entries.map(entry => entry.id)).toEqual([testing.id, blocker.id, nextStep.id])
    expect(text.match(/min \(user-entered\)/g)).toHaveLength(1)
    expect(text).toContain("25 min (user-entered)")
    expect(text).toContain("Blockers")
    expect(text).toContain("Next steps")
    for (const row of [testing, blocker, nextStep]) expect(text).toContain(reference(row.source))
  })

  it("represents empty and partial project coverage across all formats", () => {
    const draft = buildDraft("Weekly progress", scope, [], false)
    for (const kind of ["md", "txt"] as const) {
      const text = serialize(draft, kind)
      expect(text).toContain("No source entries in this scope")
      expect(text).toContain("partial · page limit")
      expect(text).toContain("complete")
    }
    const [header, ...rows] = readQuotedCsv(serialize(draft, "csv"))
    expect(rows).toHaveLength(2)
    expect(rows.map(row => row[header.indexOf("coverage")])).toEqual(["complete", "partial · page limit"])
  })

  it("serializes reviewed wording, origin and provenance into Markdown, text and CSV", () => {
    const draft = buildDraft("Weekly progress", scope, [northCommit, testing], false)
    const entry = draft.entries.find(item => item.id === northCommit.id)!
    entry.edited = "Reviewed <draft> & label."
    const md = serialize(draft, "md")
    expect(md).toContain("Reviewed \\<draft\\> \\& label\\.")
    expect(md).toContain(`[Commit source](${reference(entry.source)})`)
    expect(serialize(draft, "txt")).toContain("Reviewed <draft> & label.")
    const [header, note, imported] = readQuotedCsv(serialize(draft, "csv"))
    expect(note[header.indexOf("text")]).toBe(testing.text)
    expect(note[header.indexOf("user_entered_minutes")]).toBe("25")
    expect(imported[header.indexOf("text")]).toBe(entry.edited)
    expect(imported[header.indexOf("edited")]).toBe("yes")
    expect(imported[header.indexOf("source")]).toBe(reference(entry.source))
  })

  it.each(["=1+1", "+123", "-123", "@sample", "  =1+1", "\tfixture", "\nfixture"])(
    "treats spreadsheet-sensitive text %j as text in CSV only", input => {
      const draft = buildDraft("Weekly progress", scope, [northCommit], false)
      draft.entries[0].edited = input
      const [header, row] = readQuotedCsv(serialize(draft, "csv"))
      expect(row[header.indexOf("text")]).toBe("'" + input)
      expect(serialize(draft, "txt")).toContain(input)
    },
  )
})

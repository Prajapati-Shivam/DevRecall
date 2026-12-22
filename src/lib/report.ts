import { z } from "zod"
import { coverageSchema, day, formats, reference, rowSchema, sha, zone, type Row } from "./activity"

export const reportScope = z.object({
  start: day, end: day, timeZone: zone, author: z.string().max(80), weekStart: z.enum(["Monday", "Sunday"]),
  projects: z.array(z.object({ key: z.string().max(220), name: z.string().max(160), branch: z.string().max(200),
    head: sha.nullable().optional(), coverage: coverageSchema })).max(5),
})
export const draftSchema = z.object({
  format: z.enum(formats), scope: reportScope, demo: z.boolean(),
  entries: z.array(rowSchema.extend({ edited: z.string().max(4000).optional() })).max(3000),
})
export type Draft = z.infer<typeof draftSchema>
export type ReportScope = z.infer<typeof reportScope>

export function buildDraft(format: Draft["format"], scope: ReportScope, rows: Row[], demo: boolean): Draft {
  const projects = new Set(scope.projects.map(project => project.key))
  const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0
  return { format, scope, demo, entries: rows.filter(row => projects.has(row.project) && row.day >= scope.start && row.day <= scope.end)
    .sort((a, b) => {
      const section = (row: Row) => format === "Daily standup" && row.category === "blocker" ? 1 :
        format === "Daily standup" && row.category === "next step" ? 2 : 0
      const byDay = compare(a.day, b.day)
      const byProject = compare(a.project, b.project)
      return section(a) - section(b) || (format === "Timesheet description" ? byDay || byProject : byProject || byDay) || compare(a.id, b.id)
    }) }
}

export const coverageText = (coverage: ReportScope["projects"][number]["coverage"]) =>
  [coverage.state, ...coverage.reasons.map(reason => reason.replaceAll("_", " ")),
    ...(coverage.unmatched ? [`${coverage.unmatched} unlinked`] : []),
    ...(coverage.invalid ? [`${coverage.invalid} invalid`] : [])].join(" · ")

function markdown(text: string) {
  return text.replace(/[\\`*_{}\[\]()<>#+\-.!|&]/g, "\\$&").replace(/\r?\n/g, "\n  ")
}
function csvCell(text: string) {
  const safe = /^[\s\p{Cc}\p{Cf}]*[=+@-]|^[\t\r\n]/u.test(text) ? "'" + text : text
  return '"' + safe.replaceAll('"', '""') + '"'
}

export function serialize(draft: Draft, format: "md" | "txt" | "csv") {
  const { scope } = draft
  const title = `${draft.format}${draft.demo ? " · Demo workspace" : ""}`
  const period = `${scope.start} to ${scope.end} · ${scope.timeZone} · ${scope.author} · Week starts ${scope.weekStart}`
  const projectMap = new Map(scope.projects.map(project => [project.key, project]))
  const coverage = scope.projects.map(project =>
    `${project.name} / ${project.branch}${project.head ? " @ " + project.head : ""} — ${coverageText(project.coverage)}`)
  if (format === "csv") {
    const header = ["format","workspace","start","end","timezone","author","week_start","date","project","branch","head","category","text",
      "source","provenance","edited","user_entered_minutes","coverage"]
    const prefix = [draft.format, draft.demo ? "Demo" : "Public", scope.start, scope.end, scope.timeZone, scope.author, scope.weekStart]
    const rows = draft.entries.map(entry => {
      const project = projectMap.get(entry.project)
      return [...prefix, entry.day, project?.name ?? entry.project, project?.branch ?? "", project?.head ?? "", entry.category,
        entry.edited ?? entry.text, reference(entry.source), entry.source.type, entry.edited === undefined ? "no" : "yes",
        entry.minutes?.toString() ?? "", project ? coverageText(project.coverage) : "unqueried"]
    })
    for (const project of scope.projects) {
      if (!draft.entries.some(entry => entry.project === project.key)) {
        rows.push([...prefix, "", project.name, project.branch, project.head ?? "", "", "", "", "", "", "", coverageText(project.coverage)])
      }
    }
    return [header, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n") + "\r\n"
  }
  const escape = format === "md" ? markdown : (text: string) => text
  const lines = [format === "md" ? "# " + escape(title) : title, escape(period), "", "Coverage", ...coverage.map(escape)]
  if (!draft.entries.length) lines.push("", "No source entries in this scope. Check coverage above.")
  let previous = ""
  for (const entry of draft.entries) {
    const name = projectMap.get(entry.project)?.name ?? entry.project
    const section = draft.format === "Daily standup" ? entry.category === "blocker" ? "Blockers" :
      entry.category === "next step" ? "Next steps" : "Observed activity and notes" : ""
    const heading = draft.format === "Timesheet description" ? `${entry.day} · ${name}` :
      [section, name, draft.format === "Weekly progress" ? entry.day : ""].filter(Boolean).join(" · ")
    if (heading !== previous) { lines.push("", (format === "md" ? "## " : "") + escape(heading)); previous = heading }
    const origin = entry.source.type === "note" ? "Manual note" : entry.source.type === "demo" ? "Demo commit" : "Git commit"
    const text = `[${origin}${entry.edited === undefined ? "" : " · User-edited"}] ${entry.edited ?? entry.text}`
    const duration = entry.minutes ? ` · ${entry.minutes} min (user-entered)` : ""
    const source = reference(entry.source)
    const link = format === "md" && entry.source.type === "git" ? `[Commit source](${source})` : escape(source)
    lines.push(`- ${escape(text + duration)} — ${link}`)
  }
  return lines.join("\n") + "\n"
}

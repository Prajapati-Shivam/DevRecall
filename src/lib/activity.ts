import { Temporal } from "@js-temporal/polyfill"
import { z } from "zod"

export const owner = z.string().regex(/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i)
export const repo = z.string().regex(/^[\w.-]{1,100}$/).refine(value => ![".", ".."].includes(value) && !/\.git$/i.test(value))
export const branch = z.string().min(1).max(200).refine(value =>
  !value.startsWith("refs/") && !value.startsWith("-") && !value.includes("..") &&
  value.split("/").every(part => /^[\w-][\w.-]*$/.test(part) && !part.endsWith(".") && !part.endsWith(".lock")))
export const day = z.iso.date()
export const zone = z.string().max(80).refine(value => {
  if (value !== "UTC" && !/^[a-z_+-]+\/[a-z\d_+/-]+$/i.test(value)) return false
  try { new Intl.DateTimeFormat("en", { timeZone: value }); return true } catch { return false }
})
export const sha = z.string().regex(/^[a-f0-9]{40}$/)
export const id = z.number().int().positive()
export const categories = ["feature", "fix", "refactor", "docs", "other"] as const
export const kinds = ["work", "testing", "research", "debugging", "meeting", "blocker", "next step"] as const
export const formats = ["Daily standup", "Weekly progress", "Timesheet description"] as const

export const requestSchema = z.strictObject({
  owner, repo, branch, author: owner, start: day, end: day, timeZone: zone,
  publicPersonalProject: z.literal(true), expectedRepoId: id.optional(), expectedAuthorId: id.optional(),
})
export type ImportRequest = z.infer<typeof requestSchema>

export function windowFor(start: string, end: string, timeZone: string) {
  const first = Temporal.PlainDate.from(start)
  const last = Temporal.PlainDate.from(end)
  const span = first.until(last).days
  if (span < 0 || span > 30) throw new RangeError("Choose between 1 and 31 calendar days.")
  for (let offset = 0; offset <= span; offset++) {
    const selected = first.add({ days: offset })
    if (!selected.toZonedDateTime(timeZone).toPlainDate().equals(selected)) throw new RangeError("A selected date does not exist in this timezone.")
  }
  const lower = first.toZonedDateTime(timeZone).toInstant()
  const upper = last.add({ days: 1 }).toZonedDateTime(timeZone).toInstant()
  return { lower: lower.epochMilliseconds, upper: upper.epochMilliseconds,
    since: lower.subtract({ seconds: 1 }).toString({ smallestUnit: "second" }), until: upper.toString({ smallestUnit: "second" }) }
}

export function localDay(instant: string, timeZone: string) {
  return Temporal.Instant.from(instant).toZonedDateTimeISO(timeZone).toPlainDate().toString()
}
export function weekOf(value: string, weekStart: "Monday" | "Sunday") {
  const date = Temporal.PlainDate.from(value)
  const first = date.subtract({ days: (date.dayOfWeek - (weekStart === "Monday" ? 1 : 7) + 7) % 7 })
  return [first.toString(), first.add({ days: 6 }).toString()] as const
}

export function subjectOf(message: string) {
  const first = message.split(/\r\n|[\r\n\u2028\u2029]/u, 1)[0].replace(/[\p{Cc}\p{Cf}]/gu, "").trim()
  const masked = first.replace(/[^\s<>()[\],;:"@]+@[^\s<>()[\],;:"@]+/gu, "[email removed]")
  const points = Array.from(masked)
  return { subject: points.slice(0, 240).join(""), flags: [
    ...(masked !== first ? ["redacted"] : []), ...(points.length > 240 ? ["truncated"] : []),
  ] }
}

export function categorize(subject: string): typeof categories[number] {
  const prefix = /^(feat|fix|refactor|docs)(?:\([^()]+\))?!?:\s+\S/i.exec(subject)?.[1].toLowerCase()
  if (prefix === "feat") return "feature"
  if (prefix === "fix" || prefix === "refactor" || prefix === "docs") return prefix
  return "other"
}

export const coverageSchema = z.object({ state: z.enum(["complete","partial","unavailable","unqueried"]),
  reasons: z.array(z.string().max(80)).max(12), pages: z.number().int().min(0).max(5),
  matched: z.number().int().nonnegative(), unmatched: z.number().int().nonnegative(), invalid: z.number().int().nonnegative(),
  retryAfterSeconds: z.number().int().positive().optional(),
})
export type Coverage = z.infer<typeof coverageSchema>
export const importSchema = z.object({
  scope: requestSchema.omit({ publicPersonalProject: true, expectedAuthorId: true, expectedRepoId: true })
    .extend({ repoId: id, authorId: id, head: sha.nullable() }),
  activity: z.array(z.object({ sha, committedAt: z.iso.datetime(), subject: z.string().max(480),
    flags: z.array(z.enum(["redacted","truncated"])).max(2), category: z.enum(categories) })).max(500),
  coverage: coverageSchema,
})
export type ImportResult = z.infer<typeof importSchema>

export const projectSchema = z.object({
  key: z.string().min(1).max(220), owner, repo, branch, repoId: id.optional(),
  authorId: id.optional(), resolvedAuthor: owner.optional(),
})
export type Project = z.infer<typeof projectSchema>

export const noteSchema = z.object({
  id: z.uuid(), revision: z.number().int().positive(), project: z.string().max(220), day, kind: z.enum(kinds),
  text: z.string().trim().min(1).refine(value => Array.from(value).length <= 2000),
  minutes: z.number().int().min(1).max(1440).optional(),
})
export type Note = z.infer<typeof noteSchema>

export const sourceSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("git"), owner, repo, sha }),
  z.object({ type: z.literal("demo"), id: z.string().max(80) }),
  z.object({ type: z.literal("note"), id: z.uuid(), revision: z.number().int().positive() }),
])
export type Source = z.infer<typeof sourceSchema>
export const rowSchema = z.object({
  id: z.string().max(280), project: z.string().max(220), day, category: z.enum([...categories, ...kinds]),
  text: z.string().max(4000), source: sourceSchema, minutes: noteSchema.shape.minutes,
  flags: z.array(z.string().max(20)).max(2).optional(),
})
export type Row = z.infer<typeof rowSchema>
export const emptyCoverage = (state: Coverage["state"], reason?: string): Coverage =>
  ({ state, reasons: reason ? [reason] : [], pages: 0, matched: 0, unmatched: 0, invalid: 0 })

export function reference(source: Source) {
  if (source.type === "git") return `https://github.com/${source.owner}/${source.repo}/commit/${source.sha}`
  if (source.type === "note") return `Local note ${source.id} (revision ${source.revision})`
  return `Demo fixture ${source.id}`
}

export function notesToRows(notes: Note[]): Row[] {
  return notes.map(note => ({ id: note.id, project: note.project, day: note.day, category: note.kind,
    text: note.text, minutes: note.minutes, source: { type: "note", id: note.id, revision: note.revision } }))
}

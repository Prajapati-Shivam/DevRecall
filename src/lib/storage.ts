import { z } from "zod"
import { day, noteSchema, owner, projectSchema, zone } from "./activity"
import { demoEnd, demoNotes, demoProjects, demoStart } from "./demo"
import { draftSchema } from "./report"

const workspaceSchema = z.object({
  projects: z.array(projectSchema).max(5), notes: z.array(noteSchema).max(500), draft: draftSchema.nullable(),
  start: day, end: day, author: z.union([owner, z.literal("")]),
})
export const storageSchema = z.object({
  version: z.literal(1), revision: z.string(), mode: z.enum(["demo","public"]),
  theme: z.enum(["light","dark"]), timeZone: zone, weekStart: z.enum(["Monday","Sunday"]),
  demo: workspaceSchema, public: workspaceSchema,
})
export type Saved = z.infer<typeof storageSchema>
export type LocalWorkspace = Saved["demo"]
const key = "devrecall.workspace"

export function defaults(): Saved {
  const detected = zone.safeParse(Intl.DateTimeFormat().resolvedOptions().timeZone)
  const today = new Date().toISOString().slice(0,10)
  return { version: 1, revision: "", mode: "demo", theme: "light", timeZone: detected.success ? detected.data : "UTC", weekStart: "Monday",
    demo: { projects: demoProjects, notes: demoNotes, start: demoStart, end: demoEnd, draft: null, author: "demo-writer" },
    public: { projects: [], notes: [], start: today, end: today, draft: null, author: "" } }
}

export function load(): Saved {
  const raw = localStorage.getItem(key)
  return raw === null ? defaults() : storageSchema.parse(JSON.parse(raw))
}

export async function save(next: Saved, signal?: AbortSignal) {
  const write = () => {
    if (load().revision !== next.revision) throw new Error("Saved data changed in another tab. Reload to use the latest data.")
    const saved = storageSchema.parse({ ...next, revision: crypto.randomUUID() })
    localStorage.setItem(key, JSON.stringify(saved))
    return saved
  }
  return navigator.locks ? navigator.locks.request(key, { signal }, write) : write()
}

export async function clear() {
  const remove = () => {
    localStorage.removeItem(key)
    if (localStorage.getItem(key) !== null) throw new Error("Could not clear local data.")
    return defaults()
  }
  return navigator.locks ? navigator.locks.request(key, remove) : remove()
}
export function isWorkspaceStorage(event: StorageEvent) {
  return event.key === key || event.key === null
}

"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ArrowDown, ArrowDownToLine, ArrowRight, BookOpen, CalendarDays, CircleHelp, Clock3, Code2, Copy, FileText, GitBranch, GitCommitHorizontal, LayoutList, Moon, Plus, Search, Settings, Sun, Trash2 } from "lucide-react"
import { Button } from "./button"
import { branch, categories, day, emptyCoverage, formats, importSchema, kinds, localDay, noteSchema, notesToRows, owner, repo, requestSchema, weekOf, windowFor, zone, type ImportRequest, type ImportResult, type Project, type Row } from "../lib/activity"
import { demoEnd, demoRows, demoStart } from "../lib/demo"
import { buildDraft, coverageText, serialize, type Draft, type ReportScope } from "../lib/report"
import { clear, defaults, isWorkspaceStorage, load, save, type LocalWorkspace, type Saved } from "../lib/storage"

const navigation = [
  ["Timeline", LayoutList], ["Reports", FileText], ["Projects", GitBranch], ["Settings", Settings],
] as const
type View = typeof navigation[number][0]
type SaveMode = "optimistic" | "replace-draft"
type Snapshot =
  | { result: ImportResult; error?: never }
  | { result?: never; error: string; request: ImportRequest }
const displayDate = (value: string) => new Intl.DateTimeFormat("en-US", {
  weekday: "long", month: "long", day: "numeric", timeZone: "UTC",
}).format(new Date(value + "T00:00:00Z"))
const errorText: Record<string, string> = {
  invalid_date_range: "Choose 1–31 valid reporting dates and a supported timezone.",
  repository_unavailable: "Repository unavailable. Check the coordinates and public visibility.",
  author_unavailable: "GitHub account unavailable. Check the login.",
  branch_unavailable: "Branch unavailable. Check the exact branch name.",
  selection_changed: "The selected identity or coordinates changed. Remove and re-add the reviewed project.",
  rate_limit: "GitHub requests are temporarily limited.",
  timeout: "The import timed out. Try a shorter period.",
  upstream_failure: "GitHub did not return usable data. Try again.",
}

export function Workspace() {
  // Remount on clear so transient fields, open editors and pending work reset together.
  const [session, setSession] = useState(0)
  const reset = useCallback(() => setSession(current => current + 1), [])
  return <WorkspaceSession key={session} cleared={session > 0} onClear={reset} />
}

function WorkspaceSession({ cleared, onClear }: { cleared: boolean; onClear: () => void }) {
  const [saved, setSaved] = useState<Saved>(defaults)
  const savedRef = useRef(saved)
  const writing = useRef(false)
  const pendingSave = useRef<AbortController | null>(null)
  const [view, setView] = useState<View>("Timeline")
  const [status, setStatus] = useState(cleared ? "Local data cleared." : "")
  const [busy, setBusy] = useState(false)
  const controller = useRef<AbortController | null>(null)
  const [snapshots, setSnapshots] = useState<Record<string, Snapshot>>({})
  const [query, setQuery] = useState("")
  const [projectFilter, setProjectFilter] = useState("")
  const [category, setCategory] = useState("")
  const [dateFilter, setDateFilter] = useState("")
  const [ascending, setAscending] = useState(false)
  const [limit, setLimit] = useState(50)
  const [editing, setEditing] = useState<string | null>(null)
  const [inspection, setInspection] = useState<Row | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [format, setFormat] = useState<Draft["format"]>("Weekly progress")
  const [reportDate, setReportDate] = useState("")
  const [reportEnd, setReportEnd] = useState("")
  const [reportProject, setReportProject] = useState("")
  const [exportFormat, setExportFormat] = useState<"md" | "txt" | "csv">("md")
  const demo = saved.mode === "demo"
  const workspace = saved[saved.mode]
  const editedNote = workspace.notes.find(note => note.id === editing)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const data = load()
        savedRef.current = data
        setSaved(data)
      } catch { setStatus("Saved data could not be read. You can work in memory or clear local data in Settings.") }
    }, 0)
    function onStorage(event: StorageEvent) {
      if (!isWorkspaceStorage(event) || event.storageArea !== localStorage) return
      if (event.newValue === null) onClear()
      else setStatus("Saved data changed in another tab. Reload before saving again.")
    }
    window.addEventListener("storage", onStorage)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("storage", onStorage)
      controller.current?.abort()
      pendingSave.current?.abort()
    }
  }, [onClear])

  async function change(update: (current: Saved) => Saved, mode: SaveMode = "optimistic") {
    if (writing.current) { setStatus("A save is in progress. Try again in a moment."); return false }
    writing.current = true
    const next = update(savedRef.current)
    if (mode === "optimistic") {
      savedRef.current = next
      setSaved(next)
    }
    pendingSave.current = new AbortController()
    try {
      const stored = await save(next, pendingSave.current.signal)
      savedRef.current = stored
      setSaved(stored)
      setStatus("Saved on this device.")
      return true
    } catch {
      setStatus(mode === "replace-draft"
        ? "Could not save the replacement. Your previous draft is still available. Export it before reloading or free up space and try again."
        : "Changes are in memory. Browser storage is unavailable or changed in another tab. Export your work before reloading.")
      return false
    } finally { writing.current = false; pendingSave.current = null }
  }
  const updateWorkspace = (update: (current: LocalWorkspace) => LocalWorkspace, mode?: SaveMode) =>
    change(current => ({ ...current, [current.mode]: update(current[current.mode]) }), mode)

  function snapshotFor(project: Project, start: string, end: string): Snapshot | undefined {
    const snapshot = snapshots[project.key]
    if (!snapshot) return
    const scope = snapshot.result ? snapshot.result.scope : snapshot.request
    if (scope.branch !== project.branch || scope.timeZone !== saved.timeZone ||
        scope.author.toLowerCase() !== workspace.author.toLowerCase()) return
    // Only a successful import can also describe a narrower period.
    const applies = snapshot.result
      ? scope.start <= start && scope.end >= end
      : scope.start === start && scope.end === end
    return applies ? snapshot : undefined
  }

  function scopeProjects(start: string, end: string, selected = ""): ReportScope["projects"] {
    return workspace.projects.filter(project => !selected || selected === project.key).map(project => {
      const details = { key: project.key, name: project.repo, branch: project.branch }
      if (demo) {
        const coverage = start >= demoStart && end <= demoEnd
          ? emptyCoverage("complete") : emptyCoverage("partial", "outside demo fixture")
        return { ...details, coverage }
      }
      const snapshot = snapshotFor(project, start, end)
      if (snapshot?.result) {
        return { ...details, head: snapshot.result.scope.head, coverage: snapshot.result.coverage }
      }
      if (snapshot?.error) {
        return { ...details, coverage: emptyCoverage("unavailable", snapshot.error.slice(0, 80)) }
      }
      return { ...details, coverage: emptyCoverage("unqueried", "import this scope") }
    })
  }

  function rowsFor(start: string, end: string): Row[] {
    const commits: Row[] = demo ? demoRows : workspace.projects.flatMap(project => {
      const result = snapshotFor(project, start, end)?.result
      if (!result) return []
      return result.activity.map(record => ({
        id: `${result.scope.repoId}:${record.sha}`, project: project.key, day: localDay(record.committedAt, saved.timeZone),
        category: record.category, text: record.subject || "No subject", flags: record.flags,
        source: { type: "git", owner: result.scope.owner, repo: result.scope.repo, sha: record.sha },
      }))
    })
    return [...commits, ...notesToRows(workspace.notes)].filter(row => row.day >= start && row.day <= end)
  }
  const scopedRows = rowsFor(workspace.start, workspace.end)
  const rows = scopedRows.filter(row => (!projectFilter || row.project === projectFilter) &&
    (!category || category === row.category) && (!dateFilter || row.day === dateFilter) &&
    (!query.trim() || row.text.toLowerCase().includes(query.trim().toLowerCase())))
    .sort((a, b) => (ascending ? a.day.localeCompare(b.day) : b.day.localeCompare(a.day)) ||
      a.project.localeCompare(b.project) || a.id.localeCompare(b.id))
  const grouped = new Map<string, Row[]>()
  for (const row of rows.slice(0, limit)) {
    const group = grouped.get(row.day) ?? []
    group.push(row)
    grouped.set(row.day, group)
  }
  const projectName = (key: string) => workspace.projects.find(project => project.key === key)?.repo ?? "Removed project"
  const draft = workspace.draft

  function navigate(target: View) { setView(target); setStatus("") }
  function switchMode() {
    controller.current?.abort()
    void change(current => ({ ...current, mode: current.mode === "demo" ? "public" : "demo" }))
    setProjectFilter(""); setCategory(""); setDateFilter(""); setReportDate(""); setReportEnd(""); setReportProject(""); setInspection(null)
    setView(demo ? "Projects" : "Timeline")
  }

  function addProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const fields = { owner: owner.safeParse(String(data.get("owner")).trim()), repo: repo.safeParse(String(data.get("repo")).trim()),
      branch: branch.safeParse(String(data.get("branch")).trim()) }
    if (!fields.owner.success || !fields.repo.success || !fields.branch.success || !data.has("eligible")) {
      setStatus("Enter valid public GitHub coordinates and confirm project eligibility."); return
    }
    const key = `${fields.owner.data}/${fields.repo.data}`.toLowerCase()
    if (workspace.projects.length >= 5 || workspace.projects.some(project => project.key === key)) {
      setStatus("Choose up to five distinct repositories."); return
    }
    const project = { key, owner: fields.owner.data, repo: fields.repo.data, branch: fields.branch.data }
    void updateWorkspace(current => ({ ...current, projects: [...current.projects, project] }))
    event.currentTarget.reset()
  }

  async function runImport() {
    if (busy || writing.current || demo) return
    const input = workspace.projects.map(project => requestSchema.safeParse({
      owner: project.owner, repo: project.repo, branch: project.branch, author: workspace.author,
      start: workspace.start, end: workspace.end, timeZone: saved.timeZone, publicPersonalProject: true,
      expectedRepoId: project.repoId,
      expectedAuthorId: project.resolvedAuthor?.toLowerCase() === workspace.author.toLowerCase() ? project.authorId : undefined,
    }))
    if (!input.length || input.some(item => !item.success)) { setStatus("Add a project and select a valid GitHub author, dates and timezone."); return }
    try { windowFor(workspace.start, workspace.end, saved.timeZone) }
    catch { setStatus(errorText.invalid_date_range); return }
    const run = new AbortController()
    controller.current = run
    setBusy(true); setSnapshots({}); setStatus("Importing public commit metadata…")
    const incoming: Record<string, Snapshot> = {}
    let authorId: number | undefined
    let retryAfter: number | undefined
    try {
      for (const [index, parsed] of input.entries()) {
        if (!parsed.success || run.signal.aborted) break
        const key = workspace.projects[index].key
        try {
          const response = await fetch("/api/activity", { method: "POST", headers: { "content-type": "application/json" },
            signal: run.signal, body: JSON.stringify({ ...parsed.data, expectedAuthorId: parsed.data.expectedAuthorId ?? authorId }) })
          const payload = await response.json()
          if (run.signal.aborted) break
          if (!response.ok) {
            const code = typeof payload.code === "string" ? payload.code : "upstream_failure"
            incoming[key] = { request: parsed.data, error: errorText[code] ?? code.replaceAll("_", " ") }
            retryAfter = typeof payload.retryAfterSeconds === "number" ? payload.retryAfterSeconds : undefined
          } else {
            const result = importSchema.parse(payload)
            incoming[key] = { result }
            authorId = result.scope.authorId
            retryAfter = result.coverage.retryAfterSeconds
          }
        } catch {
          if (run.signal.aborted) break
          incoming[key] = { request: parsed.data, error: errorText.upstream_failure }
        }
        setSnapshots({ ...incoming })
        if (retryAfter) break
      }
      if (run.signal.aborted) return
      await updateWorkspace(current => ({ ...current, projects: current.projects.map(project => {
        const scope = incoming[project.key]?.result?.scope
        return scope ? { ...project, repoId: scope.repoId, authorId: scope.authorId, resolvedAuthor: scope.author } : project
      }) }))
      setStatus(retryAfter ? `Import paused. Retry in about ${retryAfter} seconds.` : "Import finished. Review coverage for each project.")
    } finally { if (controller.current === run) { setBusy(false); controller.current = null } }
  }

  function showNote(id = "") { setEditing(id); dialog.current?.showModal() }
  function submitNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const minutes = String(data.get("minutes")).trim()
    const note = noteSchema.safeParse({
      id: editedNote?.id ?? crypto.randomUUID(), revision: (editedNote?.revision ?? 0) + 1, project: data.get("project"),
      day: data.get("day"), kind: data.get("kind"), text: data.get("text"), minutes: minutes ? Number(minutes) : undefined,
    })
    if (!note.success || !workspace.projects.some(project => project.key === note.data.project) || (!editedNote && workspace.notes.length >= 500)) {
      setStatus("Enter a valid project, date and note. Use 1–1,440 minutes and up to 2,000 characters."); return
    }
    void updateWorkspace(current => ({ ...current, notes: [...current.notes.filter(item => item.id !== note.data.id), note.data] }))
    dialog.current?.close()
  }

  function generate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const chosen = reportDate || (format === "Daily standup" ? workspace.end : workspace.start)
    let start = chosen
    let end = format === "Timesheet description" ? reportEnd || workspace.end : chosen
    try {
      if (format === "Weekly progress") [start, end] = weekOf(chosen, saved.weekStart)
      windowFor(start, end, demo ? "UTC" : saved.timeZone)
    } catch { setStatus(errorText.invalid_date_range); return }
    if (draft && !window.confirm("Replace the current saved draft, including its edits?")) return
    const scope: ReportScope = { start, end, timeZone: demo ? "UTC" : saved.timeZone, weekStart: saved.weekStart,
      author: workspace.author || "Author not selected", projects: scopeProjects(start, end, reportProject) }
    void updateWorkspace(current => ({ ...current, draft: buildDraft(format, scope, rowsFor(start, end), demo) }),
      draft ? "replace-draft" : "optimistic")
  }

  function download(kind: "md" | "txt" | "csv") {
    if (!draft) return
    const file = new Blob([serialize(draft, kind)], { type: kind === "csv" ? "text/csv;charset=utf-8" : "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(file)
    const anchor = document.createElement("a")
    anchor.href = url; anchor.download = `devrecall-${draft.scope.start}.${kind}`; anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatus(`Exported ${kind.toUpperCase()}.`)
  }

  async function copy() {
    if (!draft) return
    try { await navigator.clipboard.writeText(serialize(draft, "txt")); setStatus("Report copied.") }
    catch { setStatus("Clipboard access is unavailable. Select the report preview to copy it manually.") }
  }

  function sourceControl(row: Row) {
    if (row.source.type === "git") return <a className="source" href={`https://github.com/${row.source.owner}/${row.source.repo}/commit/${row.source.sha}`}
      target="_blank" rel="noreferrer">Commit {row.source.sha.slice(0, 7)} <ArrowRight size={12} /></a>
    if (row.source.type === "demo") return <button type="button" className="source" onClick={() => setInspection(row)}>Demo source <ArrowRight size={12} /></button>
    const source = row.source
    const note = workspace.notes.find(item => item.id === source.id)
    return note ? <button type="button" className="source" onClick={() => showNote(note.id)}>Local note{note.revision !== source.revision ? " · Updated" : ""} <ArrowRight size={12} /></button> :
      <span className="muted">Local note unavailable</span>
  }

  return <div className="app" data-theme={saved.theme}>
    <aside className="sidebar">
      <button className="brand" onClick={() => navigate("Timeline")}><span className="brand-icon"><BookOpen size={19} /></span><span>DevRecall<small>WORK JOURNAL</small></span></button>
      <nav aria-label="Workspace">{navigation.map(([label, Icon]) => <button key={label} aria-current={view === label ? "page" : undefined} onClick={() => navigate(label)}>
        <Icon size={18} />{label}
      </button>)}</nav>
      <div className="sidebar-bottom"><div className="workspace-label"><span className="workspace-icon"><Code2 size={17} /></span>
        <div>{demo ? "Demo workspace" : "Public workspace"}<small>{demo ? "Fictional data" : "Local to this browser"}</small></div></div>
        <button className="theme" onClick={() => void change(current => ({ ...current, theme: current.theme === "light" ? "dark" : "light" }))}>
          {saved.theme === "light" ? <Moon size={16} /> : <Sun size={16} />}{saved.theme === "light" ? "Dark mode" : "Light mode"}
        </button>
      </div>
    </aside>
    <main>
      <header className="top"><span><BookOpen size={16} /> Workspace <span className="slash">/</span> <strong>{view}</strong></span>
        <Button onClick={switchMode} disabled={busy}>{demo ? "Use public repositories" : "Open demo"} <ArrowRight size={15} /></Button></header>
      <div className="content">
        <div className="heading"><div><p className="eyebrow"><span />{demo ? "DEMO WORKSPACE" : "PUBLIC WORKSPACE"}</p>
          <h1>{view === "Timeline" ? "Activity timeline" : view}</h1>
          <p className="intro">{{ Timeline: "A record of your commits and work notes, with their sources in reach.",
            Reports: "Review the evidence and turn it into a work update.", Projects: "Choose the repositories and Git history to include.",
            Settings: "Manage your preferences and data on this device." }[view]}</p></div>
          {view === "Timeline" && <Button variant="primary" disabled={!workspace.projects.length} onClick={() => showNote()}><Plus size={17} /> Add note</Button>}
        </div>
        <div className="status" role="status">{status}</div>
        {view === "Timeline" && <>
          <div className="scope-bar"><CalendarDays size={17} /><strong>{workspace.start} – {workspace.end}</strong><span className="scope-divider" />
            <span>{demo ? "UTC · Fixture week" : `${saved.timeZone} · ${workspace.author || "Select a GitHub author"}`}</span>
            <button className="source scope-link" onClick={() => navigate("Projects")}>Manage scope <ArrowRight size={14} /></button></div>
          <div className="stats">{[[GitCommitHorizontal,"Commits",scopedRows.filter(row => row.source.type !== "note").length],
            [FileText,"Work notes",scopedRows.filter(row => row.source.type === "note").length],
            [GitBranch,"Projects",workspace.projects.length]].map(([Icon, label, total], index) => {
              const StatIcon = Icon as typeof GitBranch
              return <div className="stat" key={String(label)}><div className={`stat-icon stat-${index}`}><StatIcon size={19} /></div>
                <div><span>{String(label)}</span><strong>{String(total)}</strong></div></div>
            })}</div>
          {!demo && <div className="coverage">{scopeProjects(workspace.start, workspace.end).map(project =>
            <p key={project.key}><strong>{project.name}</strong> · {coverageText(project.coverage)}</p>)}</div>}
          <section className="panel activity" aria-label="Recent activity"><div className="panel-heading"><h2>Recent activity</h2><span className="muted">{rows.length} entries</span></div>
            <div className="filters">
              <label className="search"><Search size={17} /><input aria-label="Search activity" value={query} onChange={event => { setQuery(event.target.value); setLimit(50) }} placeholder="Search activity…" /></label>
              <select aria-label="Filter project" value={projectFilter} onChange={event => { setProjectFilter(event.target.value); setLimit(50) }}><option value="">All projects</option>{workspace.projects.map(project => <option key={project.key} value={project.key}>{project.repo}</option>)}</select>
              <select aria-label="Filter category" value={category} onChange={event => { setCategory(event.target.value); setLimit(50) }}><option value="">All categories</option>{[...categories,...kinds].map(kind => <option key={kind}>{kind}</option>)}</select>
              <input type="date" aria-label="Filter by date" value={dateFilter} onChange={event => { setDateFilter(event.target.value); setLimit(50) }} />
              <Button onClick={() => setAscending(!ascending)}><ArrowDown size={15} className={ascending ? "rotate" : ""} />{ascending ? "Oldest" : "Newest"}</Button>
            </div>
            {busy && <p className="empty">Loading public activity…</p>}
            {!rows.length && !busy && <p className="empty">No entries in this view. Review the filters and project coverage.</p>}
            {[...grouped].map(([date, items]) => <section key={date}><h3 className="day-heading"><CalendarDays size={15} />{displayDate(date)}</h3>
              {items.map(row => <div className="activity-row" key={row.id}><div className={`row-icon ${row.source.type === "note" ? "note-icon" : ""}`}>{row.source.type === "note" ? <FileText size={17} /> : <GitCommitHorizontal size={18} />}</div>
                <div className="row-main"><p>{row.text}</p><div className="row-meta"><span>{projectName(row.project)}</span>
                  <span className={`badge tag-${row.category.replace(" ", "-")}`}>{row.category}</span>
                  {row.source.type === "note" && <span>Manual note</span>}
                  {row.minutes && <span><Clock3 size={12} /> {row.minutes} min · user-entered</span>}
                  {!!row.flags?.length && <span>{row.flags.join(", ")}</span>}</div>
                </div>{sourceControl(row)}</div>)}</section>)}
            {rows.length > limit && <div className="panel-heading"><Button onClick={() => setLimit(limit + 50)}>Load more activity</Button></div>}
          </section>
        </>}
        {view === "Projects" && <>
          <section className="panel section-pad"><h2>Reporting scope</h2>
            {demo ? <p className="muted">The fictional demo covers {demoStart} through {demoEnd} in UTC. It runs after the app is loaded without external requests.</p> :
              <><form className="fields" onSubmit={event => {
                event.preventDefault()
                const data = new FormData(event.currentTarget)
                const author = owner.safeParse(String(data.get("author")).trim())
                const start = day.safeParse(data.get("start")); const end = day.safeParse(data.get("end"))
                const timeZone = zone.safeParse(String(data.get("zone")).trim())
                if (!author.success || !start.success || !end.success || !timeZone.success) { setStatus("Enter a valid GitHub login, date range and IANA timezone."); return }
                try { windowFor(start.data, end.data, timeZone.data) } catch { setStatus(errorText.invalid_date_range); return }
                void change(current => ({ ...current, timeZone: timeZone.data, public: { ...current.public,
                  author: author.data, start: start.data, end: end.data } }))
              }}><label>GitHub author<input name="author" defaultValue={workspace.author} placeholder="GitHub login" required disabled={busy} /></label>
                <label>Start date<input name="start" type="date" defaultValue={workspace.start} required disabled={busy} /></label>
                <label>End date<input name="end" type="date" defaultValue={workspace.end} required disabled={busy} /></label>
                <label>Timezone<input name="zone" defaultValue={saved.timeZone} required disabled={busy} /></label>
                <Button disabled={busy}>Save scope</Button></form>
                <div className="action-line"><Button variant="primary" disabled={busy || !workspace.projects.length} onClick={() => void runImport()}><GitCommitHorizontal size={16} /> Import saved scope</Button>
                  {busy && <Button onClick={() => { controller.current?.abort(); setStatus("Import canceled. Finished projects remain available.") }}>Cancel import</Button>}</div>
              </>}
          </section>
          {!demo && <section className="panel section-pad"><h2>Add a public repository</h2>
            <form className="fields" onSubmit={addProject}>
              <label>Owner<input name="owner" required maxLength={39} disabled={busy} /></label>
              <label>Repository<input name="repo" required maxLength={100} disabled={busy} /></label>
              <label>Branch<input name="branch" required maxLength={200} defaultValue="main" disabled={busy} /></label>
              <label className="check"><input type="checkbox" name="eligible" required disabled={busy} /> This is a public, non-employer project.</label>
              <Button disabled={busy} variant="primary"><Plus size={16} /> Add repository</Button>
            </form>
          </section>}
          <section className="panel section-pad"><h2>Selected projects</h2>
            {!workspace.projects.length && <p className="muted">Add a repository to start.</p>}
            {workspace.projects.map(project => {
              const coverage = scopeProjects(workspace.start, workspace.end, project.key)[0]
              return <div key={project.key} className="project-line"><GitBranch size={18} /><div><strong>{project.owner}/{project.repo}</strong>
                <p className="muted">{project.branch} · {coverageText(coverage.coverage)}{coverage.head && ` · ${coverage.head.slice(0, 7)}`}</p></div>
                {!demo && <><form className="inline-form" onSubmit={event => {
                  event.preventDefault()
                  const value = branch.safeParse(String(new FormData(event.currentTarget).get("branch")).trim())
                  if (!value.success) { setStatus("Enter a supported branch name."); return }
                  void updateWorkspace(current => ({ ...current, projects: current.projects.map(item => item.key === project.key ? { ...item, branch: value.data } : item) }))
                }}><input aria-label={`Branch for ${project.repo}`} name="branch" defaultValue={project.branch} required disabled={busy} /><Button disabled={busy}>Save branch</Button></form>
                  <Button aria-label={`Remove ${project.repo}`} disabled={busy} onClick={() => {
                    if (!window.confirm("Remove this project? Existing local notes and draft sources are retained.")) return
                    if (writing.current) { setStatus("A save is in progress. Try again in a moment."); return }
                    setSnapshots(current => {
                      const remaining = { ...current }
                      delete remaining[project.key]
                      return remaining
                    })
                    void updateWorkspace(current => ({ ...current, projects: current.projects.filter(item => item.key !== project.key) }))
                    setProjectFilter(""); setReportProject("")
                  }}><Trash2 size={16} /></Button></>}
              </div>
            })}
          </section>
        </>}
        {view === "Reports" && <>
          <section className="panel section-pad"><h2>Generate a draft</h2>
            <form className="fields" onSubmit={generate}>
              <label>Format<select value={format} onChange={event => { setFormat(event.target.value as Draft["format"]); setReportDate("") }}>{formats.map(item => <option key={item}>{item}</option>)}</select></label>
              <label>{format === "Weekly progress" ? "Date in reporting week" : "Reporting date"}<input type="date" value={reportDate || (format === "Daily standup" ? workspace.end : workspace.start)} onChange={event => setReportDate(event.target.value)} required /></label>
              {format === "Timesheet description" && <label>End date<input type="date" value={reportEnd || workspace.end} onChange={event => setReportEnd(event.target.value)} required /></label>}
              <label>Project<select value={reportProject} onChange={event => setReportProject(event.target.value)}><option value="">All selected projects</option>{workspace.projects.map(project => <option key={project.key} value={project.key}>{project.repo}</option>)}</select></label>
              <Button variant="primary"><FileText size={16} /> Generate draft</Button>
            </form>
          </section>
          {draft && <section className="panel section-pad"><h2>{draft.format}</h2>
            <p className="muted">{draft.scope.start} – {draft.scope.end} · {draft.scope.timeZone} · {draft.scope.author}</p>
            <div className="coverage">{draft.scope.projects.map(project => <p key={project.key}><strong>{project.name}</strong> / {project.branch} · {coverageText(project.coverage)}</p>)}</div>
            {!draft.entries.length && <p className="empty">No source entries in this scope. Check coverage above.</p>}
            {draft.entries.map(entry => <form className="entry" key={entry.id + draft.scope.start + draft.format + (entry.edited ?? "")} onSubmit={event => {
              event.preventDefault()
              const value = String(new FormData(event.currentTarget).get("entry")).trim()
              if (!value || Array.from(value).length > 2000) { setStatus("Enter 1–2,000 characters."); return }
              void updateWorkspace(current => !current.draft ? current : { ...current, draft: { ...current.draft,
                entries: current.draft.entries.map(item => item.id === entry.id ? { ...item, edited: value === item.text ? undefined : value } : item) } })
            }}>
              <div className="row-meta"><strong>{projectName(entry.project)}</strong><span>{entry.day}</span><span className="badge">{entry.category}</span>{entry.edited !== undefined && <span>User-edited</span>}</div>
              {entry.edited !== undefined && <p className="muted">Original · {entry.text}</p>}
              <textarea aria-label={`Edit entry ${entry.id}`} name="entry" defaultValue={entry.edited ?? entry.text} required />
              <div className="action-line">{sourceControl(entry)}{entry.minutes && <span className="muted">{entry.minutes} min · user-entered</span>}<Button>Save edit</Button></div>
            </form>)}
            <h3>Export preview</h3>
            <label className="preview-label">File format<select value={exportFormat} onChange={event => setExportFormat(event.target.value as typeof exportFormat)}>
              <option value="md">Markdown</option><option value="txt">Plain text</option><option value="csv">CSV</option></select></label>
            {exportFormat === "csv" && <p className="muted">Formula-like spreadsheet fields get a leading apostrophe.</p>}
            <pre className="preview">{serialize(draft, exportFormat)}</pre>
            <div className="action-line"><Button variant="primary" onClick={() => download(exportFormat)}><ArrowDownToLine size={16} /> Download {exportFormat.toUpperCase()}</Button>
              <Button onClick={() => void copy()}><Copy size={16} /> Copy plain text</Button></div>
          </section>}
        </>}
        {view === "Settings" && <>
          <section className="panel section-pad"><h2>Preferences</h2><div className="fields">
            <label>Theme<select value={saved.theme} onChange={event => void change(current => ({ ...current, theme: event.target.value as Saved["theme"] }))}><option value="light">Light</option><option value="dark">Dark</option></select></label>
            <label>Week starts<select value={saved.weekStart} onChange={event => void change(current => ({ ...current, weekStart: event.target.value as Saved["weekStart"] }))}><option>Monday</option><option>Sunday</option></select></label>
            <Button disabled={busy} onClick={() => void change(current => {
              const reset = defaults()
              return { ...current, theme: reset.theme, timeZone: reset.timeZone, weekStart: reset.weekStart }
            })}>Reset preferences</Button>
          </div></section>
          <section className="panel section-pad"><h2>Local data</h2>
            <p className="muted">This browser stores selected projects, notes, drafts and preferences. Review notes in Timeline and drafts in Reports.</p>
            <p>{saved.demo.notes.length + saved.public.notes.length} notes · {Number(Boolean(saved.demo.draft)) + Number(Boolean(saved.public.draft))} saved drafts</p>
            <Button onClick={async () => {
              if (writing.current) { setStatus("A save is in progress. Try again in a moment."); return }
              if (!window.confirm("Clear DevRecall data from this browser and restore the demo?")) return
              controller.current?.abort()
              writing.current = true
              try { await clear(); onClear() }
              catch { setStatus("Browser storage could not be cleared.") }
              finally { writing.current = false }
            }}><Trash2 size={16} /> Clear local data</Button>
          </section>
        </>}
      </div>
    </main>
    <dialog ref={dialog} aria-labelledby="note-title" onClose={() => setEditing(null)}>
      {editing !== null && <form className="note-form" onSubmit={submitNote}><h2 id="note-title">{editedNote ? "Edit note" : "Add a work note"}</h2>
        <label>Project<select name="project" required defaultValue={editedNote?.project ?? projectFilter}>
          <option value="">Select project</option>{workspace.projects.map(project => <option key={project.key} value={project.key}>{project.repo}</option>)}</select></label>
        <div className="fields"><label>Date<input type="date" name="day" defaultValue={editedNote?.day ?? workspace.end} required /></label>
          <label>Category<select name="kind" defaultValue={editedNote?.kind ?? "work"}>{kinds.map(kind => <option key={kind}>{kind}</option>)}</select></label>
          <label>Minutes (optional)<input type="number" name="minutes" min={1} max={1440} defaultValue={editedNote?.minutes} /></label></div>
        <label>Note<textarea name="text" defaultValue={editedNote?.text} required maxLength={4000} /></label>
        <p role="status" className="muted">{status}</p>
        <div className="action-line"><Button variant="primary">Save note</Button><Button type="button" onClick={() => dialog.current?.close()}>Cancel</Button>
          {editedNote && <Button type="button" onClick={() => {
            if (!window.confirm("Delete this note? Saved drafts may retain its wording.")) return
            void updateWorkspace(current => ({ ...current, notes: current.notes.filter(note => note.id !== editedNote.id) }))
            dialog.current?.close()
          }}><Trash2 size={15} /> Delete note</Button>}</div>
      </form>}
    </dialog>
    {inspection && <div className="inspection" role="region" aria-label="Demo source"><CircleHelp size={18} /><div><strong>Fictional commit · {inspection.id}</strong><p>{inspection.day} · {projectName(inspection.project)}</p><p>{inspection.text}</p></div><Button onClick={() => setInspection(null)}>Close</Button></div>}
  </div>
}

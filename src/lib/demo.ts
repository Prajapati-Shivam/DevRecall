import { categorize, type Note, type Project, type Row } from "./activity"

export const demoProjects: Project[] = [
  { key: "lantern", owner: "fictional-lab", repo: "Lantern", branch: "main" },
  { key: "fieldnotes", owner: "fictional-lab", repo: "Fieldnotes", branch: "main" },
  { key: "waypoint", owner: "fictional-lab", repo: "Waypoint", branch: "main" },
]
export const demoStart = "2026-06-08"
export const demoEnd = "2026-06-14"

const history = [
  ["lantern", "12", "feat(search): add keyboard shortcuts to the search panel"],
  ["fieldnotes", "12", "fix(sync): keep page order when restoring a draft"],
  ["waypoint", "11", "docs: update the local development guide"],
  ["lantern", "11", "refactor(filters): share the date range controls"],
  ["fieldnotes", "10", "feat(editor): add an inline link preview"],
  ["waypoint", "10", "fix(routes): preserve the selected stop on reload"],
  ["lantern", "09", "docs: document the accessibility checklist"],
  ["fieldnotes", "09", "feat(export): add a clean Markdown download"],
  ["waypoint", "08", "refactor(map): simplify marker styling"],
  ["lantern", "08", "Refresh sample fixtures"],
]

export const demoRows: Row[] = history.map(([project, date, text], index) => {
  const id = `demo-${String(index + 1).padStart(2, "0")}`
  return { id, project, day: `2026-06-${date}`, text, category: categorize(text), source: { type: "demo", id } }
})

export const demoNotes: Note[] = [
  { id: "75b5bb6c-4fe7-4d10-a012-3f72f38ef629", revision: 1, project: "lantern", day: "2026-06-12",
    kind: "testing", text: "Checked keyboard navigation through the search and filter controls.", minutes: 25 },
  { id: "75b5bb6c-4fe7-4d10-a012-3f72f38ef630", revision: 1, project: "fieldnotes", day: "2026-06-11",
    kind: "meeting", text: "Discussed draft recovery and export copy with the demo design team." },
]
